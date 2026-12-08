import type { Evidence } from '../types/report';

export const bulletList = (items: string[], emptyText: string): string =>
  items.length > 0 ? items.map((item) => `- ${item}`).join('\n') : `- _${emptyText}_`;

export const codeRef = (e: Evidence): string => `\`${e.filePath}:${e.startLine}-${e.endLine}\``;

// ~~~ fences: an excerpt may itself contain ``` (e.g. Markdown files). Indented to sit under a list item.
export const fencedBlock = (text: string): string => `  ~~~\n${text.replace(/^/gm, '  ')}\n  ~~~`;

export const tableRows = (rows: [string, string][]): string =>
  ['| | |', '|---|---|', ...rows.map(([key, value]) => `| ${key} | ${value} |`)].join('\n');
