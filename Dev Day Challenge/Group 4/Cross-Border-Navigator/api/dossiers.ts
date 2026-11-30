import fs from 'node:fs/promises';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';

const DOSSIER_DIR = path.resolve(process.cwd(), 'africa-regulatory');

export default async function handler(_req: IncomingMessage, res: ServerResponse) {
  try {
    const entries = await fs.readdir(DOSSIER_DIR, { withFileTypes: true });
    const allMd = entries
      .filter((e) => e.isFile() && e.name.toLowerCase().endsWith('.md'))
      .map((e) => e.name)
      .sort();

    const countryFiles = allMd.filter(
      (name) => !name.startsWith('_') && name.toLowerCase() !== 'readme.md',
    );
    const templateFiles = allMd.filter(
      (name) => name.startsWith('_') || name.toLowerCase() === 'readme.md',
    );

    const dossiers = await Promise.all(
      countryFiles.map(async (fileName) => {
        const fullPath = path.join(DOSSIER_DIR, fileName);
        const stat = await fs.stat(fullPath);
        const rawMarkdown = await fs.readFile(fullPath, 'utf-8');
        return {
          fileName,
          rawMarkdown,
          sizeBytes: stat.size,
          updatedAt: stat.mtime.toISOString(),
        };
      }),
    );

    const templates = await Promise.all(
      templateFiles.map(async (fileName) => {
        const rawMarkdown = await fs.readFile(path.join(DOSSIER_DIR, fileName), 'utf-8');
        return { fileName, rawMarkdown };
      }),
    );

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        directory: 'africa-regulatory',
        count: dossiers.length,
        dossiers,
        templates,
      }),
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to read dossier directory';
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: message }));
  }
}
