import type { Dirent } from 'node:fs';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { MANIFEST_FILES, PRE_SCAN } from '../consts/agent';
import type { PreScan } from '../types/agent';

const readEntries = async (dir: string): Promise<Dirent[]> => {
  try {
    return (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    return []; // unreadable dir: skip, the scan is best-effort
  }
};

const extensionOf = (file: string): string => path.extname(file) || '(none)';

const topExtensions = (files: string[]): Record<string, number> => {
  const counts = new Map<string, number>();
  for (const file of files) {
    counts.set(extensionOf(file), (counts.get(extensionOf(file)) ?? 0) + 1);
  }
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, PRE_SCAN.topExtensions);

  return Object.fromEntries(sorted);
};

// Deterministic, no AI. Breadth-first walk built only from Dirent names under the realpath root;
// symlinked dirs are Dirents of type symlink, so they are never entered.
export async function runPreScan(root: string, ignoredDirs: readonly string[]): Promise<PreScan> {
  const ignored = new Set(ignoredDirs);
  const files: string[] = [];
  const skippedDirs = new Set<string>();
  const queue: { rel: string; depth: number }[] = [{ rel: '', depth: 0 }];
  let truncated = false;

  for (let next = queue.shift(); next; next = queue.shift()) {
    for (const entry of await readEntries(path.join(root, next.rel))) {
      const rel = next.rel ? `${next.rel}/${entry.name}` : entry.name;
      if (entry.isDirectory() && ignored.has(entry.name)) {
        skippedDirs.add(entry.name);
      } else if (entry.isDirectory() && next.depth < PRE_SCAN.maxDepth) {
        queue.push({ rel, depth: next.depth + 1 });
      } else if (entry.isFile()) {
        files.push(rel);
      }
    }
    if (files.length >= PRE_SCAN.maxFiles) {
      truncated = true;
      break;
    }
  }
  const manifests = files.filter((f) => MANIFEST_FILES.has(path.basename(f)));

  return {
    fileCount: files.length,
    truncated,
    files,
    manifests,
    extensionCounts: topExtensions(files),
    skippedDirs: [...skippedDirs],
  };
}
