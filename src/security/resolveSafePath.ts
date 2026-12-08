import { realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { TOOL_ERROR_CODE } from '../consts/toolErrorCodes';
import { ToolError } from '../utils/errors';

// path.sep matters: "/repo-evil" starts with "/repo" but is not inside it.
export const isInside = (root: string, target: string): boolean =>
  target === root || target.startsWith(root + path.sep);

const violation = (requested: string, reason: string): ToolError =>
  new ToolError(TOOL_ERROR_CODE.PATH_VIOLATION, `Refused "${requested}": ${reason}`);

export async function openWorkspace(dir: string): Promise<string> {
  const root = await realpath(path.resolve(dir));
  if (!(await stat(root)).isDirectory()) {
    throw new Error(`Workspace is not a directory: ${dir}`);
  }

  return root;
}

export async function resolveSafePath(root: string, requested: string): Promise<string> {
  if (requested.includes('\0')) {
    throw violation(requested, 'contains a null byte');
  }
  if (path.isAbsolute(requested)) {
    throw violation(requested, 'absolute paths are not allowed');
  }

  const candidate = path.resolve(root, requested);
  if (!isInside(root, candidate)) {
    throw violation(requested, 'escapes the workspace');
  }

  let real: string;
  try {
    real = await realpath(candidate);
  } catch {
    throw new ToolError(TOOL_ERROR_CODE.NOT_FOUND, `Not found or not accessible: ${requested}`);
  }
  // realpath follows every symlink on the way, so a link pointing outside is caught here.
  if (!isInside(root, real)) {
    throw violation(requested, 'resolves via symlink outside the workspace');
  }

  return real;
}

export const toWorkspaceRelative = (root: string, real: string): string =>
  path.relative(root, real).split(path.sep).join('/') || '.';
