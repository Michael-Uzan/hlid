import { existsSync } from 'node:fs';
import { mkdir, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { isInside } from '../security/resolveSafePath';
import type { OutputPaths } from '../types/cli';
import type { Report } from '../types/report';
import { renderMarkdown } from '../markdown/renderMarkdown';

export function outputPaths(outFile: string): OutputPaths {
  const markdown = path.resolve(outFile);
  const dir = path.dirname(markdown);
  const base = markdown.endsWith('.md') ? markdown.slice(0, -'.md'.length) : markdown;

  return { dir, markdown, json: `${base}.json`, trajectory: path.join(dir, 'trajectory.jsonl') };
}

// Resolve symlinks through the deepest folder that already exists, then re-attach the rest.
async function realTarget(dir: string): Promise<string> {
  let existing = dir;
  while (!existsSync(existing)) {
    existing = path.dirname(existing);
  }

  return path.join(await realpath(existing), path.relative(existing, dir));
}

// The workspace is read-only for Hlid too: refuse an --out inside it, checked BEFORE creating anything.
export async function prepareOutputDir(paths: OutputPaths, workspaceRoot: string): Promise<void> {
  if (isInside(workspaceRoot, await realTarget(paths.dir))) {
    throw new Error(`Refusing to write into the workspace (it is read-only): ${paths.dir}`);
  }
  await mkdir(paths.dir, { recursive: true });
}

export async function writeReport(paths: OutputPaths, report: Report): Promise<void> {
  await writeFile(paths.json, `${JSON.stringify(report, null, 2)}\n`);
  await writeFile(paths.markdown, renderMarkdown(report));
}
