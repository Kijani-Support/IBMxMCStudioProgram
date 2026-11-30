import fs from 'node:fs/promises';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';

const DOSSIER_DIR = path.resolve(process.cwd(), 'africa-regulatory');

export default async function handler(_req: IncomingMessage, res: ServerResponse) {
  try {
    let dossiersCount = 0;
    try {
      const entries = await fs.readdir(DOSSIER_DIR, { withFileTypes: true });
      dossiersCount = entries.filter(
        (e) =>
          e.isFile() &&
          e.name.toLowerCase().endsWith('.md') &&
          !e.name.startsWith('_') &&
          e.name.toLowerCase() !== 'readme.md',
      ).length;
    } catch {
      dossiersCount = 0;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const geminiConfigured = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        status: 'ok',
        dossiersCount,
        geminiConfigured,
        timestamp: new Date().toISOString(),
      }),
    );
  } catch (error) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        status: 'error',
        error: error instanceof Error ? error.message : 'Health check failed',
      }),
    );
  }
}
