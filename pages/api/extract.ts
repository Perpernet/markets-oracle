import type { NextApiRequest, NextApiResponse } from 'next';
import { enhancedPDFProcessor } from '../../utils/enhancedPDFProcessor';

type OutputFormat = 'txt' | 'md' | 'json' | 'csv' | 'xlsx' | 'pdf';

type EncodedFile = {
  name: string;
  type: string;
  size: number;
  content: string; // base64
};

type ExtractOptions = {
  pageRanges?: string; // e.g. "1-3,5"
  regexInclude?: string[];
  regexExclude?: string[];
  anchors?: string[];
  schema?: any; // optional JSON schema for targeted fields
  formats: OutputFormat[];
  combine?: boolean;
  columnSynonyms?: { product?: string[]; quantity?: string[]; unitPrice?: string[]; totalPrice?: string[] };
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' } as any);
  }

  try {
    const { files, options } = req.body as { files: EncodedFile[]; options: ExtractOptions };
    if (!Array.isArray(files) || files.length === 0) {
      return res.status(400).json({ error: 'No files provided' } as any);
    }

    const formats = (options?.formats || []) as OutputFormat[];
    if (formats.length === 0) {
      return res.status(400).json({ error: 'No output formats requested' } as any);
    }

    const results: Array<{ filename: string; formats: Partial<Record<OutputFormat, string>>; summary?: string; error?: string }> = [];
    const combinedRows: string[] = [];
    const combinedSheets: Array<{ name: string; rows: string[][] }> = [];
    const requestSynonyms = sanitizeSynonyms(options?.columnSynonyms);
    let csvHeaderWritten = false;

    for (const f of files) {
      try {
        // Build a file-like object for our processors
        const fileObject = {
          name: f.name,
          type: f.type,
          size: f.size,
          content: f.content,
        } as any;

        const doc = await enhancedPDFProcessor.processPDF(fileObject, {
          useAdvancedParsing: true,
          extractTables: true,
          detectImages: false,
          createSessions: false,
        });

        // Basic ROI filtering — pageRanges/regex/anchors as pre/post filters
        let text = doc.extractedText || '';
        if (options?.anchors && options.anchors.length > 0) {
          const needle = options.anchors.find(a => text.toLowerCase().includes(a.toLowerCase()));
          if (needle) {
            const idx = text.toLowerCase().indexOf(needle.toLowerCase());
            text = text.slice(idx);
          }
        }
        if (options?.regexInclude && options.regexInclude.length > 0) {
          text = options.regexInclude
            .map((pattern) => {
              try { return (text.match(new RegExp(pattern, 'g')) || []).join('\n'); } catch { return ''; }
            })
            .filter(Boolean)
            .join('\n');
        }
        if (options?.regexExclude && options.regexExclude.length > 0) {
          for (const pattern of options.regexExclude) {
            try { text = text.replace(new RegExp(pattern, 'g'), ''); } catch {}
          }
        }

        // Schema-guided extraction (simple heuristic placeholder)
        let schemaJson: any = undefined;
        if (options?.schema && typeof options.schema === 'object') {
          schemaJson = options.schema;
        }
        const schemaOutput: Record<string, string> = {};
        if (schemaJson?.fields && Array.isArray(schemaJson.fields)) {
          for (const field of schemaJson.fields) {
            const name = String(field.name || '').trim();
            const pattern = String(field.pattern || '').trim();
            if (!name || !pattern) continue;
            try {
              const m = text.match(new RegExp(pattern, 'i'));
              schemaOutput[name] = m?.[0] || '';
            } catch {
              schemaOutput[name] = '';
            }
          }
        }

        const out: Partial<Record<OutputFormat, string>> = {};
        if (formats.includes('txt')) out.txt = text;
        if (formats.includes('md')) out.md = '``\n' + text + '\n``';
        if (formats.includes('json')) out.json = JSON.stringify({ filename: f.name, text, schema: schemaOutput, tables: doc.structuredData.tables }, null, 2);
        if (formats.includes('csv') || formats.includes('xlsx')) {
          // From tables if available; otherwise derive from schema
          const rows: string[] = [];
          const matrix: string[][] = [];
          if (doc.structuredData.tables.length > 0) {
            for (const t of doc.structuredData.tables) {
              const header = (t.headers || []).map((h: string) => safeCsv(h)).join(',');
              if (header && !rows.includes(header)) rows.push(header);
              if (matrix.length === 0) matrix.push((t.headers || []).map((h: string) => String(h || '')));
              for (const r of t.rows || []) {
                const line = (r || []).map((c: any) => safeCsv(String(c?.content ?? c ?? ''))).join(',');
                rows.push(line);
                matrix.push(((r || []).map((c: any) => String(c?.content ?? c ?? ''))));
              }
            }
          } else if (Object.keys(schemaOutput).length > 0) {
            const header = Object.keys(schemaOutput).map(safeCsv).join(',');
            const line = Object.values(schemaOutput).map(v => safeCsv(String(v || ''))).join(',');
            rows.push(header, line);
            matrix.push(Object.keys(schemaOutput), Object.values(schemaOutput).map(v => String(v || '')));
          } else {
            rows.push('text');
            rows.push(safeCsv(text));
            matrix.push(['text'], [text]);
          }
          if (formats.includes('csv')) out.csv = rows.join('\n');

          if (formats.includes('xlsx')) {
            const sheets: Array<{ name: string; rows: string[][] }> = [];
            const baseName = sheetNameFromFilename(f.name);
            sheets.push({ name: baseName, rows: matrix });
            // Try to add canonical Items sheet if mapping available
            const canonical = canonicalizeItemsTable(matrix, requestSynonyms);
            if (canonical && canonical.length > 1) {
              sheets.push({ name: (baseName + '_items').substring(0,31), rows: canonical });
            }
            const xlsxBase64 = await createXlsxBase64(sheets);
            out.xlsx = xlsxBase64;
          }

          if (options?.combine) {
            if (!csvHeaderWritten) {
              const header = deriveCombinedHeader(doc, schemaOutput);
              combinedRows.push(header);
              csvHeaderWritten = true;
            }
            const combinedLine = deriveCombinedRow(doc, schemaOutput, f.name);
            combinedRows.push(combinedLine);

            // For combined XLSX, store per-file sheets (raw + canonical when possible)
            const baseName = sheetNameFromFilename(f.name);
            combinedSheets.push({ name: baseName, rows: matrix });
            const canonical = canonicalizeItemsTable(matrix, requestSynonyms);
            if (canonical && canonical.length > 1) {
              combinedSheets.push({ name: (baseName + '_items').substring(0,31), rows: canonical });
            }
          }
        }

        // Optional PDF report
        if (formats.includes('pdf')) {
          const pdfBase64 = await createPdfReportBase64({
            filename: f.name,
            documentType: String(doc?.advancedData?.documentType || ''),
            text,
            schema: schemaOutput,
            tableCount: doc?.structuredData?.tables?.length || 0,
          });
          out.pdf = pdfBase64;
        }

        results.push({ filename: f.name, formats: out, summary: doc.advancedData?.documentType });
      } catch (err: any) {
        results.push({ filename: f.name, formats: {}, error: err?.message || 'Failed to process file' });
      }
    }

    const payload: any = { results };
    if (formats.includes('csv') && options?.combine && combinedRows.length > 0) {
      payload.combinedCsv = combinedRows.join('\n');
    }
    if (formats.includes('xlsx') && options?.combine && combinedSheets.length > 0) {
      payload.combinedXlsx = await createXlsxBase64(combinedSheets);
    }

    return res.status(200).json(payload);
  } catch (e: any) {
    return res.status(500).json({ error: e?.message || 'Internal error' } as any);
  }
}

function safeCsv(s: string): string {
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

function deriveCombinedHeader(doc: any, schemaOutput: Record<string, string>): string {
  const base = ['filename', 'document_type'];
  const schemaKeys = Object.keys(schemaOutput);
  if (schemaKeys.length > 0) return [...base, ...schemaKeys].map(safeCsv).join(',');
  // If tables exist, use first table headers
  const t = doc?.structuredData?.tables?.[0];
  if (t?.headers?.length) return [...base, ...t.headers].map(safeCsv).join(',');
  return [...base, 'text_excerpt'].map(safeCsv).join(',');
}

function deriveCombinedRow(doc: any, schemaOutput: Record<string, string>, filename: string): string {
  const base = [filename, String(doc?.advancedData?.documentType || '')];
  const schemaKeys = Object.keys(schemaOutput);
  if (schemaKeys.length > 0) return [...base, ...schemaKeys.map(k => String(schemaOutput[k] || ''))].map(safeCsv).join(',');
  const t = doc?.structuredData?.tables?.[0];
  if (t?.rows?.[0]) {
    const row = t.rows[0];
    const values = Array.isArray(row) ? row.map((c: any) => String(c?.content ?? c ?? '')) : [];
    return [...base, ...values].map(safeCsv).join(',');
  }
  const excerpt = String((doc?.extractedText || '').slice(0, 120));
  return [...base, excerpt].map(safeCsv).join(',');
}

// ---------- Helpers for XLSX and PDF generation ----------
async function createXlsxBase64(sheets: Array<{ name: string; rows: string[][] }>): Promise<string> {
  const XLSX = require('xlsx');
  const wb = XLSX.utils.book_new();
  for (const sheet of sheets) {
    const aoa = sheet.rows && sheet.rows.length > 0 ? sheet.rows : [['No data']];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    XLSX.utils.book_append_sheet(wb, ws, sheet.name.substring(0, 31));
  }
  const base64: string = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
  return base64;
}

async function createPdfReportBase64(opts: { filename: string; documentType: string; text: string; schema: Record<string, string>; tableCount: number; }): Promise<string> {
  const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]); // A4
  const { width } = page.getSize();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  let y = 800;
  const lineHeight = 14;
  const drawText = (t: string, size = 12, color = rgb(0, 0, 0)) => {
    const lines = wrapText(t, width - 80, size, font);
    for (const ln of lines) {
      if (y < 40) { y = 800; doc.addPage([595.28, 841.89]); }
      page.drawText(ln, { x: 40, y, size, font, color });
      y -= lineHeight;
    }
  };
  drawText('Document Analysis Report', 16);
  drawText(`File: ${opts.filename}`);
  drawText(`Type: ${opts.documentType}`);
  drawText(`Tables detected: ${opts.tableCount}`);
  if (Object.keys(opts.schema).length > 0) {
    drawText('Schema Fields:', 14);
    for (const [k, v] of Object.entries(opts.schema)) drawText(`- ${k}: ${v}`);
  }
  drawText('Excerpt:', 14);
  drawText(opts.text.slice(0, 1500));
  const bytes = await doc.save();
  // eslint-disable-next-line no-undef
  return Buffer.from(bytes).toString('base64');
}

function wrapText(text: string, maxWidth: number, size: number, font: any): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    const width = font.widthOfTextAtSize(test, size);
    if (width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function sheetNameFromFilename(name: string): string {
  return (name.replace(/\.[^/.]+$/, '') || 'Sheet').substring(0, 31);
}

// Build canonical Items table when possible using synonyms; also normalize numbers
function canonicalizeItemsTable(input: string[][], overrideSynonyms?: { product?: string[]; quantity?: string[]; unitPrice?: string[]; totalPrice?: string[] }): string[][] | null {
  try {
    if (!Array.isArray(input) || input.length === 0) return null;
    const headers = (input[0] || []).map((h) => String(h || ''));
    if (headers.length === 0) return null;
    const synonyms = overrideSynonyms && Object.keys(overrideSynonyms).length > 0 ?
      {
        product: overrideSynonyms.product || [],
        quantity: overrideSynonyms.quantity || [],
        unitPrice: overrideSynonyms.unitPrice || [],
        totalPrice: overrideSynonyms.totalPrice || []
      }
      : getRuntimeSynonyms();
    const normalizeHeader = (h: string) => h.trim().toLowerCase();
    const matchIndex = (keys: string[]): number => {
      const set = new Set(keys.map((k) => k.toLowerCase()));
      for (let i = 0; i < headers.length; i++) if (set.has(normalizeHeader(headers[i]))) return i;
      for (let i = 0; i < headers.length; i++) {
        const h = normalizeHeader(headers[i]);
        const arr = Array.from(set);
        for (let j = 0; j < arr.length; j++) if (h.includes(arr[j])) return i;
      }
      return -1;
    };
    const productIdx = matchIndex(synonyms.product);
    const qtyIdx = matchIndex(synonyms.quantity);
    const unitIdx = matchIndex(synonyms.unitPrice);
    const totalIdx = matchIndex(synonyms.totalPrice);
    if (productIdx < 0 && qtyIdx < 0 && unitIdx < 0 && totalIdx < 0) return null;
    const out: string[][] = [['Product','Quantity','Unit Price','Total']];
    for (let r = 1; r < input.length; r++) {
      const row = input[r] || [];
      const get = (idx: number) => (idx >= 0 ? String(row[idx] ?? '') : '');
      const product = get(productIdx);
      const qty = normalizeQty(get(qtyIdx));
      const unit = normalizeNumber(get(unitIdx), 2);
      const total = normalizeNumber(get(totalIdx), 2);
      out.push([product, qty, unit, total]);
    }
    return out;
  } catch {
    return null;
  }
}

function getRuntimeSynonyms(): { product: string[]; quantity: string[]; unitPrice: string[]; totalPrice: string[] } {
  try {
    const env = process.env.TABLE_COLUMN_SYNONYMS;
    if (env) return JSON.parse(env);
  } catch {}
  // hard fallback minimal, server-side; client has a richer config module
  return {
    product: ['product','item','name','description','sku'],
    quantity: ['qty','quantity','amount','count','pcs'],
    unitPrice: ['unit price','price','price/ea'],
    totalPrice: ['total','line total','sum','subtotal']
  };
}

function sanitizeSynonyms(s?: { product?: string[]; quantity?: string[]; unitPrice?: string[]; totalPrice?: string[] }) {
  const out: any = {};
  try {
    if (!s) return out;
    if (Array.isArray(s.product)) out.product = s.product.filter(Boolean).map(String);
    if (Array.isArray(s.quantity)) out.quantity = s.quantity.filter(Boolean).map(String);
    if (Array.isArray(s.unitPrice)) out.unitPrice = s.unitPrice.filter(Boolean).map(String);
    if (Array.isArray(s.totalPrice)) out.totalPrice = s.totalPrice.filter(Boolean).map(String);
  } catch {}
  return out;
}

function normalizeNumber(raw: any, fractionDigits = 2): string {
  const s0 = String(raw ?? '').trim().replace(/\s+/g, '').replace(/[^0-9,.-]/g, '');
  const lastComma = s0.lastIndexOf(',');
  const lastDot = s0.lastIndexOf('.');
  let s = s0;
  if (lastComma !== -1 && lastDot !== -1) {
    if (lastComma > lastDot) { s = s0.replace(/\./g, '').replace(/,/g, '.'); } else { s = s0.replace(/,/g, ''); }
  } else if (lastComma !== -1 && lastDot === -1) {
    s = s0.replace(/,/g, '.');
  }
  const n = Number.parseFloat(s);
  if (!Number.isFinite(n)) return '';
  return n.toFixed(fractionDigits);
}

function normalizeQty(raw: any): string {
  const s0 = String(raw ?? '').trim().replace(/\s+/g, '').replace(/[^0-9,.-]/g, '');
  const lastComma = s0.lastIndexOf(',');
  const lastDot = s0.lastIndexOf('.');
  let s = s0;
  if (lastComma !== -1 && lastDot !== -1) {
    if (lastComma > lastDot) { s = s0.replace(/\./g, '').replace(/,/g, '.'); } else { s = s0.replace(/,/g, ''); }
  } else if (lastComma !== -1 && lastDot === -1) {
    s = s0.replace(/,/g, '.');
  }
  const n = Number.parseFloat(s);
  if (!Number.isFinite(n)) return '';
  return Math.abs(n - Math.round(n)) < 1e-6 ? String(Math.round(n)) : n.toFixed(3);
}


