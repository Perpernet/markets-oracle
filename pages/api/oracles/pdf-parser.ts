import { NextApiRequest, NextApiResponse } from 'next';
import { universalFileProcessor } from '../../../utils/universalFileProcessor';
import fetch from 'node-fetch';

export const config = {
  api: { bodyParser: { sizeLimit: '50mb' } }
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { files, ocr_enabled, ocr_lang } = req.body || {};
    if (!Array.isArray(files) || files.length === 0) {
      return res.status(400).json({ error: 'No files provided' });
    }

    // If Python microservice is available, prefer it
    const pythonUrl = process.env.PDF_PARSER_URL; // must be set in env; no localhost fallback on Vercel
    try {
      const health = await fetch(`${pythonUrl}/health`, { timeout: 1000 as any });
      if (health.ok) {
        const resp = await fetch(`${pythonUrl}/parse`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            files,
            // Allow client to override; otherwise use defaults
            ocr_enabled: typeof ocr_enabled === 'boolean' ? ocr_enabled : true,
            ocr_lang: (typeof ocr_lang === 'string' && ocr_lang.trim()) ? ocr_lang.trim() : (process.env.PDF_OCR_LANG || 'eng')
          })
        });
        if (resp.ok) {
          const data = await resp.json();
          return res.status(200).json(data);
        }
      }
    } catch (_) {
      // fall back to local universal processor
    }

    // Convert incoming objects to File-like entries for universal processor
    const fileObjects = files.map((file: any) => {
      const buffer = Buffer.from(file.data, 'base64');
      return {
        name: file.name,
        type: file.type,
        size: file.size || buffer.length,
        lastModified: Date.now(),
        arrayBuffer: async () => buffer,
        slice: () => null,
        data: buffer,
        buffer
      } as any;
    });

    const processedFiles = await universalFileProcessor.processFiles(fileObjects);

    // Extract only PDFs and successful results
    const pdfResults = processedFiles
      .filter((f: any) => f.success && (f.type === 'pdf' || String(f.name || '').toLowerCase().endsWith('.pdf')))
      .map((f: any) => ({
        name: f.name,
        size: f.size,
        type: f.type,
        content: f.content,
        pages_text: f.metadata?.pages_text || [],
        tables: f.metadata?.tables || [],
        metadata: f.metadata
      }));

    // Page-based billing @ $0.0015 per page
    const pages = pdfResults.reduce((sum: number, f: any) => sum + (Number(f?.metadata?.pages) || 1), 0);
    const unitPrice = 0.0015;
    const billing = {
      request_id: `pdf_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      cost_usd: Math.round(pages * unitPrice * 1e6) / 1e6,
      files: pdfResults.length,
      pages,
      unit_price_per_page: unitPrice,
      timestamp: new Date().toISOString()
    };

    return res.status(200).json({
      success: true,
      data: { results: pdfResults },
      billing
    });
  } catch (error) {
    console.error('❌ PDF Parser error:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}


