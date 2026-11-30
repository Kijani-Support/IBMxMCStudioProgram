import { Router } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { MAX_UPLOAD_FILE_BYTES, MAX_UPLOAD_FILES } from '../src/lib/apiSecurity';

const DOSSIER_DIR = path.resolve(process.cwd(), 'africa-regulatory');
const PLAYBOOK_DIR = path.resolve(process.cwd(), 'playbooks');

export function sanitizeDossierFilename(input: string): string | null {
  const base = path.basename(input.trim()).toLowerCase().replace(/\s+/g, '-');
  if (!/^[a-z0-9][a-z0-9-_]*\.md$/.test(base)) {
    return null;
  }
  if (base.startsWith('_') || base === 'readme.md') {
    return null;
  }
  return base;
}

export function createDossierRouter(): Router {
  const router = Router();

  router.get('/api/health', async (_req, res) => {
    try {
      const entries = await fs.readdir(DOSSIER_DIR, { withFileTypes: true }).catch(() => []);
      const dossiersCount = entries.filter(
        (e) =>
          e.isFile() &&
          e.name.toLowerCase().endsWith('.md') &&
          !e.name.startsWith('_') &&
          e.name.toLowerCase() !== 'readme.md',
      ).length;
      const apiKey = process.env.GEMINI_API_KEY;
      res.json({
        status: 'ok',
        dossiersCount,
        geminiConfigured: Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY'),
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      res.status(500).json({
        status: 'error',
        error: error instanceof Error ? error.message : 'Health check failed',
      });
    }
  });

  // Read all *.md country dossiers directly from africa-regulatory/
  router.get('/api/dossiers', async (_req, res) => {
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
          const fullPath = path.join(DOSSIER_DIR, fileName);
          const rawMarkdown = await fs.readFile(fullPath, 'utf-8');
          return { fileName, rawMarkdown };
        }),
      );

      res.json({
        directory: 'africa-regulatory',
        count: dossiers.length,
        dossiers,
        templates,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to read dossier directory';
      res.status(500).json({ error: message });
    }
  });

  // Save uploaded .md dossiers into africa-regulatory/ on disk
  router.post('/api/dossiers/upload', async (req, res) => {
    try {
      const { files } = req.body as {
        files?: Array<{ fileName?: string; rawMarkdown?: string }>;
      };
      if (!Array.isArray(files) || files.length === 0) {
        res.status(400).json({ error: 'Provide at least one markdown file to save.' });
        return;
      }
      if (files.length > MAX_UPLOAD_FILES) {
        res.status(400).json({
          error: `Too many files in one upload (max ${MAX_UPLOAD_FILES} dossiers per request).`,
        });
        return;
      }

      const saved: string[] = [];
      for (const item of files) {
        if (!item.fileName || typeof item.rawMarkdown !== 'string' || !item.rawMarkdown.trim()) {
          res.status(400).json({
            error: 'Each file requires a valid fileName and non-empty markdown content.',
          });
          return;
        }
        if (item.rawMarkdown.includes('\u0000')) {
          res.status(400).json({ error: `Invalid binary/null content in "${item.fileName}".` });
          return;
        }
        if (Buffer.byteLength(item.rawMarkdown, 'utf-8') > MAX_UPLOAD_FILE_BYTES) {
          res.status(413).json({
            error: `File "${item.fileName}" exceeds per-dossier size limit (${Math.round(MAX_UPLOAD_FILE_BYTES / 1024)} KB).`,
          });
          return;
        }
        const safeName = sanitizeDossierFilename(item.fileName);
        if (!safeName) {
          res.status(400).json({
            error: `Invalid dossier filename "${item.fileName}". Use lowercase letters, numbers, hyphens, and .md extension.`,
          });
          return;
        }
        const targetPath = path.join(DOSSIER_DIR, safeName);
        await fs.writeFile(targetPath, item.rawMarkdown, 'utf-8');
        saved.push(safeName);
      }

      res.json({ savedCount: saved.length, savedFiles: saved });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save dossier file';
      res.status(500).json({ error: message });
    }
  });

  // Read project playbook & security assessment template files
  router.get('/api/playbooks', async (_req, res) => {
    try {
      const exists = await fs
        .access(PLAYBOOK_DIR)
        .then(() => true)
        .catch(() => false);
      if (!exists) {
        res.json({ playbooks: [] });
        return;
      }
      const entries = await fs.readdir(PLAYBOOK_DIR, { withFileTypes: true });
      const mdFiles = entries
        .filter((e) => e.isFile() && e.name.toLowerCase().endsWith('.md'))
        .map((e) => e.name)
        .sort();

      const playbooks = await Promise.all(
        mdFiles.map(async (fileName) => {
          const rawMarkdown = await fs.readFile(path.join(PLAYBOOK_DIR, fileName), 'utf-8');
          return { fileName, rawMarkdown };
        }),
      );
      res.json({ playbooks });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to read playbooks';
      res.status(500).json({ error: message });
    }
  });

  return router;
}
