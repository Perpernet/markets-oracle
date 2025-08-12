import React, { useCallback, useMemo, useState } from 'react';
import { Upload, FileText, Settings, Check, AlertCircle, Download } from 'lucide-react';

type OutputFormat = 'txt' | 'md' | 'json' | 'csv' | 'xlsx' | 'pdf';

type ExtractResult = {
  filename: string;
  formats: Partial<Record<OutputFormat, string>>;
  summary?: string;
  error?: string;
};

interface DocumentExtractionPanelProps {
  className?: string;
}

export default function DocumentExtractionPanel({ className = '' }: DocumentExtractionPanelProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [pageRanges, setPageRanges] = useState<string>('');
  const [regexInclude, setRegexInclude] = useState<string>('');
  const [regexExclude, setRegexExclude] = useState<string>('');
  const [anchors, setAnchors] = useState<string>('');
  const [schema, setSchema] = useState<string>('');
  const [formats, setFormats] = useState<Record<OutputFormat, boolean>>({ txt: true, md: true, json: true, csv: true, xlsx: true, pdf: false });
  const [schemaPreset, setSchemaPreset] = useState<'none' | 'invoice' | 'cart'>('none');
  const [combine, setCombine] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [results, setResults] = useState<ExtractResult[]>([]);
  const [combinedCsv, setCombinedCsv] = useState<string>('');

  const selectedFormats = useMemo<OutputFormat[]>(() => (Object.entries(formats).filter(([, v]) => v).map(([k]) => k) as OutputFormat[]), [formats]);

  const onPickFiles = useCallback((f: FileList | null) => {
    if (!f) return;
    setFiles(Array.from(f));
  }, []);

  const handleSubmit = useCallback(async () => {
    if (files.length === 0) return;
    setIsSubmitting(true);
    setResults([]);
    setCombinedCsv('');

    // Read files to base64 for API
    const encoded = await Promise.all(files.map(async (file) => {
      const arrayBuffer = await file.arrayBuffer();
      return {
        name: file.name,
        type: file.type || 'application/octet-stream',
        size: file.size,
        content: arrayBufferToBase64(arrayBuffer),
      };
    }));

    // Optional per-request synonyms: pull override from localStorage if present
    let columnSynonyms: any = undefined;
    try {
      const override = typeof window !== 'undefined' ? localStorage.getItem('table_column_synonyms') : null;
      if (override) columnSynonyms = JSON.parse(override);
    } catch {}

    const body = {
      files: encoded,
      options: {
        pageRanges: pageRanges.trim() || undefined,
        regexInclude: regexInclude.trim() ? regexInclude.split(',').map(s => s.trim()).filter(Boolean) : undefined,
        regexExclude: regexExclude.trim() ? regexExclude.split(',').map(s => s.trim()).filter(Boolean) : undefined,
        anchors: anchors.trim() ? anchors.split(',').map(s => s.trim()).filter(Boolean) : undefined,
        schema: schema.trim() ? safeParseJSON(schema) : undefined,
        formats: selectedFormats,
        combine,
        ...(columnSynonyms ? { columnSynonyms } : {}),
      }
    };

    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (!res.ok) {
        const err = await res.text();
        throw new Error(err || 'Extraction failed');
      }
      const data = await res.json();
      setResults(data.results || []);
      if (data.combinedCsv) setCombinedCsv(data.combinedCsv);
    } catch (e: any) {
      setResults(files.map(f => ({ filename: f.name, formats: {}, error: e?.message || 'Extraction failed' })));
    } finally {
      setIsSubmitting(false);
    }
  }, [files, pageRanges, regexInclude, regexExclude, anchors, schema, selectedFormats, combine]);

  const hasResults = results.length > 0;

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Settings className="w-4 h-4 text-gray-500" />
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Document Extraction (LlamaParse-like)</h3>
          </div>
        </div>

        {/* Upload */}
        <div className="mt-4">
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Upload files</label>
          <input type="file" multiple onChange={(e) => onPickFiles(e.target.files)} accept=".pdf,.txt,.md,.docx,.csv,.json" aria-label="Upload files for extraction" title="Upload files for extraction" />
          {files.length > 0 && (
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">{files.length} files selected</div>
          )}
        </div>

        {/* ROI / Filters */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Page ranges (e.g. 1-3,5)</label>
            <input value={pageRanges} onChange={(e) => setPageRanges(e.target.value)} placeholder="e.g. 1-3,5" title="Page ranges (e.g. 1-3,5)" className="w-full p-2 text-xs border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Anchors (comma-separated)</label>
            <input value={anchors} onChange={(e) => setAnchors(e.target.value)} placeholder="e.g. Invoice No, Total" title="Anchors (comma-separated)" className="w-full p-2 text-xs border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Regex include (comma-separated)</label>
            <input value={regexInclude} onChange={(e) => setRegexInclude(e.target.value)} placeholder="e.g. Invoice\s*No:\s*\w+" title="Regex include (comma-separated)" className="w-full p-2 text-xs border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Regex exclude (comma-separated)</label>
            <input value={regexExclude} onChange={(e) => setRegexExclude(e.target.value)} placeholder="e.g. Page\s*\d+\s*of\s*\d+" title="Regex exclude (comma-separated)" className="w-full p-2 text-xs border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" />
          </div>
        </div>

        {/* Schema */}
        <div className="mt-3">
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Schema (JSON, optional)</label>
          <textarea rows={4} value={schema} onChange={(e) => setSchema(e.target.value)} placeholder='{"fields":[{"name":"invoice_number","pattern":"Invoice No"}]}' title="Schema (JSON)" className="w-full p-2 text-xs border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 resize-y" />
        </div>

        {/* Formats */}
        <div className="mt-3">
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Output formats</label>
          <div className="flex flex-wrap gap-3 text-xs">
            {(['txt','md','json','csv','xlsx','pdf'] as OutputFormat[]).map(fmt => (
              <label key={fmt} className="inline-flex items-center space-x-2">
                <input type="checkbox" checked={formats[fmt]} onChange={(e) => setFormats(prev => ({ ...prev, [fmt]: e.target.checked }))} />
                <span className="text-gray-700 dark:text-gray-300 uppercase">{fmt}</span>
              </label>
            ))}
            <label className="inline-flex items-center space-x-2 ml-4">
              <input type="checkbox" checked={combine} onChange={(e) => setCombine(e.target.checked)} />
              <span className="text-gray-700 dark:text-gray-300">Combine CSV</span>
            </label>
          </div>
        </div>

        {/* Schema Preset */}
        <div className="mt-3">
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Schema preset (optional)</label>
          <div className="flex items-center gap-2 text-xs">
            <select
              value={schemaPreset}
              onChange={(e) => setSchemaPreset(e.target.value as any)}
              className="p-2 border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              title="Choose a preset to auto-fill schema"
            >
              <option value="none">None</option>
              <option value="invoice">Invoice</option>
              <option value="cart">Cart</option>
            </select>
            <button
              onClick={() => {
                if (schemaPreset === 'invoice') {
                  setSchema(JSON.stringify({
                    fields: [
                      { name: 'invoice_number', pattern: 'invoice\s*(no|number|#)\s*[:]?[\t\-A-Z0-9]+' },
                      { name: 'date', pattern: '(date|issued)\s*[:]?[\t0-9./-]+' },
                      { name: 'total', pattern: '(total|amount due|balance)\s*[:]?[\t0-9,.-]+' }
                    ]
                  }, null, 2));
                } else if (schemaPreset === 'cart') {
                  setSchema(JSON.stringify({
                    fields: [
                      { name: 'product', pattern: '(product|item|name|description)\s*' },
                      { name: 'quantity', pattern: '(qty|quantity|amount|count)\s*' },
                      { name: 'unit_price', pattern: '(unit\s*price|price)\s*[:]?[\t0-9,.-]+' },
                      { name: 'line_total', pattern: '(total|line\s*total|sum)\s*[:]?[\t0-9,.-]+' }
                    ]
                  }, null, 2));
                }
              }}
              className="px-2 py-1 rounded bg-blue-600 text-white hover:bg-blue-700"
            >
              Apply preset
            </button>
          </div>
        </div>

        <div className="mt-4">
          <button
            onClick={handleSubmit}
            disabled={isSubmitting || files.length === 0 || selectedFormats.length === 0}
            className={`inline-flex items-center px-4 py-2 rounded-md text-sm font-medium ${isSubmitting || files.length === 0 || selectedFormats.length === 0 ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
          >
            {isSubmitting ? 'Processing…' : 'Extract'}
          </button>
        </div>
      </div>

      {/* Results */}
      {hasResults && (
        <div className="space-y-3">
          {combinedCsv && (
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 flex items-center justify-between">
              <div className="text-xs text-blue-800 dark:text-blue-300">Combined CSV ready</div>
              <a
                className="inline-flex items-center text-xs text-blue-700 dark:text-blue-300 hover:underline"
                href={`data:text/csv;base64,${base64EncodeUnicode(combinedCsv)}`}
                download={`combined.csv`}
              >
                <Download className="w-3 h-3 mr-1" /> Download combined.csv
              </a>
            </div>
          )}
          {/* Server link export for combined XLSX when present */}
          {(() => {
            try {
              const combinedEntry = results.find(r => !!r.formats?.xlsx);
              if (!combinedEntry) return null;
              const base64 = combinedEntry.formats!.xlsx as string;
              const onServerExport = async () => {
                try {
                  const resp = await fetch('/api/export/xlsx-from-base64', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ base64, filename: 'combined' })
                  });
                  if (!resp.ok) throw new Error('Export failed');
                  const data = await resp.json();
                  const url = data?.url; if (url) window.open(url, '_blank');
                } catch {}
              };
              return (
                <div className="bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-lg p-3 flex items-center justify-between">
                  <div className="text-xs text-indigo-800 dark:text-indigo-300">Combined XLSX ready</div>
                  <button onClick={onServerExport} className="inline-flex items-center text-xs text-indigo-700 dark:text-indigo-300 hover:underline">
                    <Download className="w-3 h-3 mr-1" /> Download Excel (link)
                  </button>
                </div>
              );
            } catch { return null; }
          })()}
          {results.map(r => (
            <div key={r.filename} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <FileText className="w-4 h-4 text-gray-500" />
                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{r.filename}</div>
                </div>
                {r.error ? (
                  <div className="flex items-center text-xs text-red-600"><AlertCircle className="w-3 h-3 mr-1" /> {r.error}</div>
                ) : (
                  <div className="flex items-center text-xs text-green-600"><Check className="w-3 h-3 mr-1" /> Ready</div>
                )}
              </div>
              {!r.error && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {(Object.keys(r.formats) as OutputFormat[]).map(fmt => (
                    r.formats[fmt] ? (
                      fmt === 'xlsx' ? (
                        <button
                          key={fmt}
                          onClick={async () => {
                            try {
                              const base64 = r.formats[fmt]!;
                              const resp = await fetch('/api/export/xlsx-from-base64', {
                                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ base64, filename: r.filename })
                              });
                              if (!resp.ok) throw new Error('Export failed');
                              const data = await resp.json();
                              const url = data?.url; if (url) window.open(url, '_blank');
                            } catch {}
                          }}
                          className="inline-flex items-center px-2 py-1 rounded bg-gray-100 dark:bg-gray-800 text-xs text-gray-800 dark:text-gray-200"
                          title="Download Excel via link"
                        >
                          <Download className="w-3 h-3 mr-1" /> XLSX
                        </button>
                      ) : (
                      <a
                        key={fmt}
                        className="inline-flex items-center px-2 py-1 rounded bg-gray-100 dark:bg-gray-800 text-xs text-gray-800 dark:text-gray-200"
                        href={`data:${fmt === 'json' ? 'application/json' : fmt === 'csv' ? 'text/csv' : 'text/plain'};base64,${base64EncodeUnicode(r.formats[fmt]!)}`}
                        download={`${r.filename}.${fmt}`}
                      >
                        <Download className="w-3 h-3 mr-1" /> {fmt.toUpperCase()}
                      </a>)
                    ) : null
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function safeParseJSON(input: string): any | undefined {
  try {
    return JSON.parse(input);
  } catch {
    return undefined;
  }
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, Array.from(chunk));
  }
  return btoa(binary);
}

function base64EncodeUnicode(str: string): string {
  // Node SSR-safe and Browser-safe base64
  if (typeof window === 'undefined') {
    // Server: use Buffer
    // eslint-disable-next-line no-undef
    return Buffer.from(str, 'utf-8').toString('base64');
  }
  const utf8 = new TextEncoder().encode(str);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < utf8.length; i += chunkSize) {
    const chunk = utf8.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, Array.from(chunk));
  }
  return btoa(binary);
}


