import type { NextApiRequest, NextApiResponse } from 'next';
import { tempFileStore } from '../../../utils/storage/TempFileStore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const { base64, filename } = req.body || {};
    if (!base64 || typeof base64 !== 'string') {
      return res.status(400).json({ error: 'Missing base64' });
    }
    const buf = Buffer.from(base64, 'base64');
    const safeName = String(filename || 'export') + '.xlsx';
    const { id, token, expiresAt } = tempFileStore.save(
      buf,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      safeName,
      10 * 60 * 1000
    );
    const url = `${req.headers['x-forwarded-proto'] || 'http'}://${req.headers.host}/api/export/xlsx?id=${encodeURIComponent(id)}&token=${encodeURIComponent(token)}`;
    return res.status(200).json({ url, filename: safeName, expiresAt });
  } catch (e: any) {
    return res.status(500).json({ error: e?.message || 'Internal error' });
  }
}


