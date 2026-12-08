import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { openWorkspace, resolveSafePath } from '../src/security/resolveSafePath';
import { readFileTool } from '../src/tools/readFile';

let base: string;
let root: string;
const limits = { maxLinesPerRead: 200, maxFileBytes: 10_000 };

// Layout: base/{secret.txt, ws-evil/x.txt, ws/{src/app.ts, link-out, dir-out, link-in}}
beforeAll(async () => {
  base = await mkdtemp(path.join(os.tmpdir(), 'hlid-test-'));
  const ws = path.join(base, 'ws');
  await mkdir(path.join(ws, 'src'), { recursive: true });
  await mkdir(path.join(base, 'ws-evil'));
  await writeFile(path.join(ws, 'src', 'app.ts'), 'line1\nline2\nline3\n');
  await writeFile(path.join(base, 'secret.txt'), 'TOP SECRET');
  await writeFile(path.join(base, 'ws-evil', 'x.txt'), 'evil');
  await symlink(path.join(base, 'secret.txt'), path.join(ws, 'link-out'));
  await symlink(base, path.join(ws, 'dir-out'));
  await symlink(path.join(ws, 'src', 'app.ts'), path.join(ws, 'link-in'));
  root = await openWorkspace(ws);
});

afterAll(() => rm(base, { recursive: true, force: true }));

describe('resolveSafePath refuses every escape', () => {
  it.each([
    ['/etc/passwd', 'absolute path'],
    ['..', 'parent dir'],
    ['../../../../etc/passwd', 'dot-dot chain'],
    ['src/../../secret.txt', 'dot-dot through a subdir'],
    ['../ws-evil/x.txt', 'sibling dir sharing the name prefix'],
    ['link-out', 'symlink to a file outside'],
    ['dir-out/secret.txt', 'symlinked dir pointing outside'],
    ['src/app.ts\0.png', 'null byte'],
  ])('%s (%s)', async (requested) => {
    await expect(resolveSafePath(root, requested)).rejects.toMatchObject({ code: 'PATH_VIOLATION' });
  });

  it('allows normal paths and symlinks that stay inside', async () => {
    const app = path.join(root, 'src', 'app.ts');
    await expect(resolveSafePath(root, 'src/app.ts')).resolves.toBe(app);
    await expect(resolveSafePath(root, 'link-in')).resolves.toBe(app);
  });
});

describe('readFileTool', () => {
  it('goes through the guard', async () => {
    await expect(readFileTool(root, { path: 'link-out' }, limits)).rejects.toMatchObject({
      code: 'PATH_VIOLATION',
    });
  });

  it('caps the slice at maxLinesPerRead and numbers the lines', async () => {
    const r = await readFileTool(root, { path: 'src/app.ts', startLine: 2, endLine: 99 }, {
      ...limits,
      maxLinesPerRead: 1,
    });
    expect(r).toMatchObject({ startLine: 2, endLine: 2, totalLines: 3, hasMore: true, content: '2| line2' });
  });
});
