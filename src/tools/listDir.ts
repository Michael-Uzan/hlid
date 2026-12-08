import type { Dirent } from 'node:fs';
import { readdir, stat } from 'node:fs/promises';
import { DIR_ENTRY_TYPE } from '../consts/fileSystem';
import { MAX_DIR_ENTRIES } from '../consts/limits';
import { resolveSafePath, toWorkspaceRelative } from '../security/resolveSafePath';
import type { DirEntry, DirEntryType, ListDirResult } from '../types/tool';
import type { ListDirArgs } from '../types/toolArgs';
import { TOOL_ERROR_CODE } from '../consts/toolErrorCodes';
import { ToolError } from '../utils/errors';

// Dirent type comes from lstat: symlinks are reported, never followed here.
const entryType = (d: Dirent): DirEntryType => {
  if (d.isDirectory()) {
    return DIR_ENTRY_TYPE.dir;
  }
  if (d.isFile()) {
    return DIR_ENTRY_TYPE.file;
  }
  if (d.isSymbolicLink()) {
    return DIR_ENTRY_TYPE.symlink;
  }

  return DIR_ENTRY_TYPE.other;
};

const toEntry = (d: Dirent): DirEntry => ({ name: d.name, type: entryType(d) });

const byName = (a: Dirent, b: Dirent): number => a.name.localeCompare(b.name);

export async function listDirTool(
  root: string,
  args: ListDirArgs,
  ignoredDirs: readonly string[],
): Promise<ListDirResult> {
  const real = await resolveSafePath(root, args.path);
  const relPath = toWorkspaceRelative(root, real);
  if (!(await stat(real)).isDirectory()) {
    throw new ToolError(TOOL_ERROR_CODE.NOT_A_DIRECTORY, `${relPath} is not a directory`);
  }

  const ignored = new Set(ignoredDirs);
  const isIgnored = (d: Dirent): boolean => d.isDirectory() && ignored.has(d.name);

  const dirents = (await readdir(real, { withFileTypes: true })).sort(byName);
  const visible = dirents.filter((d) => !isIgnored(d));
  const entries = visible.slice(0, MAX_DIR_ENTRIES).map(toEntry);
  const skippedIgnored = dirents.filter(isIgnored).map((d) => d.name);
  const truncated = visible.length > MAX_DIR_ENTRIES;

  return { path: relPath, entries, skippedIgnored, truncated };
}
