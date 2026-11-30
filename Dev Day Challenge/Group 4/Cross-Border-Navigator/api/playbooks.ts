import fs from 'node:fs/promises';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';

const PLAYBOOK_DIR = path.resolve(process.cwd(), 'playbooks');

export default async function handler(_req: IncomingMessage, res: ServerResponse) {
  try {
    const exists = await fs
      .access(PLAYBOOK_DIR)
      .then(() => true)
      .catch(() => false);
    if (!exists) {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ playbooks: [] }));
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

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ playbooks }));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to read playbooks';
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: message }));
  }
}
