import { NextApiRequest, NextApiResponse } from 'next';
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { code, language } = req.body;
  
  if (!code || !language) {
    return res.status(400).json({ error: 'Code and language are required' });
  }

  // Very simple implementation - in production you would use sandboxing
  try {
    // Create a temporary file
    const tempDir = os.tmpdir();
    let filename = '';
    let output = '';
    
    // Basic language support
    switch (language.toLowerCase()) {
      case 'javascript':
      case 'js':
        filename = path.join(tempDir, 'code.js');
        fs.writeFileSync(filename, code);
        output = execSync(`node ${filename}`, { timeout: 5000, encoding: 'utf8' });
        break;
        
      case 'python':
      case 'py':
        filename = path.join(tempDir, 'code.py');
        fs.writeFileSync(filename, code);
        output = execSync(`python ${filename}`, { timeout: 5000, encoding: 'utf8' });
        break;
        
      default:
        return res.status(400).json({ 
          error: 'Unsupported language', 
          success: false 
        });
    }
    
    // Clean up
    if (fs.existsSync(filename)) {
      fs.unlinkSync(filename);
    }
    
    return res.status(200).json({
      data: output,
      billing: {
        request_id: `oraicle_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        cost_usd: 0.01,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error: unknown) {
    // Safe error handling
    const errorMessage = error instanceof Error 
      ? error.message 
      : 'Unknown error occurred';
    
    return res.status(500).json({
      error: 'Error executing code',
      details: errorMessage,
      success: false
    });
  }
} 