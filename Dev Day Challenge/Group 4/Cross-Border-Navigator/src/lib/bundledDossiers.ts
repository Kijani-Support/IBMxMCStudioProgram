export interface BundledMarkdownFile {
  fileName: string;
  rawMarkdown: string;
}

function loadDossierModules(): Record<string, string> {
  try {
    return import.meta.glob('../../africa-regulatory/*.md', {
      query: '?raw',
      import: 'default',
      eager: true,
    }) as Record<string, string>;
  } catch {
    return {};
  }
}

function loadPlaybookModules(): Record<string, string> {
  try {
    return import.meta.glob('../../playbooks/*.md', {
      query: '?raw',
      import: 'default',
      eager: true,
    }) as Record<string, string>;
  } catch {
    return {};
  }
}

export function getBundledDossiers(): BundledMarkdownFile[] {
  return Object.entries(loadDossierModules())
    .map(([fullPath, rawMarkdown]) => ({
      fileName: fullPath.split('/').pop() || fullPath,
      rawMarkdown,
    }))
    .filter(
      (item) =>
        item.fileName.toLowerCase().endsWith('.md') &&
        !item.fileName.startsWith('_') &&
        item.fileName.toLowerCase() !== 'readme.md',
    )
    .sort((a, b) => a.fileName.localeCompare(b.fileName));
}

export function getBundledPlaybooks(): BundledMarkdownFile[] {
  return Object.entries(loadPlaybookModules())
    .map(([fullPath, rawMarkdown]) => ({
      fileName: fullPath.split('/').pop() || fullPath,
      rawMarkdown,
    }))
    .filter((item) => item.fileName.toLowerCase().endsWith('.md'))
    .sort((a, b) => a.fileName.localeCompare(b.fileName));
}
