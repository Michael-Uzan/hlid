import { describe, expect, it } from 'vitest';
import type { ReadLogEntry } from '../src/types/state';
import { validateEvidenceGrounded } from '../src/validation/validateEvidenceGrounded';

// The agent read users.js lines 1-10 (tool-2) and 11-20 (tool-5).
const read = (startLine: number, callId: string): ReadLogEntry => ({
  path: 'src/routes/users.js',
  startLine,
  endLine: startLine + 9,
  callId,
  lines: Array.from({ length: 10 }, (_, i) => `code line ${startLine + i}`),
});
const readLog = [read(1, 'tool-2'), read(11, 'tool-5')];
const cite = (filePath: string, startLine: number, endLine: number, excerpt?: string) =>
  validateEvidenceGrounded([{ filePath, startLine, endLine, ...(excerpt ? { excerpt } : {}) }], readLog);

describe('validateEvidenceGrounded: every claim must trace to lines the agent read', () => {
  it('accepts evidence inside a read range and returns the supporting call', () => {
    expect(cite('src/routes/users.js', 3, 5)).toEqual({ ok: true, data: ['tool-2'] });
  });

  it('accepts a range spanning two reads, citing both calls', () => {
    expect(cite('./src/routes/users.js', 9, 12)).toEqual({ ok: true, data: ['tool-2', 'tool-5'] });
  });

  it('rejects a file that was never read', () => {
    const result = cite('src/config.js', 1, 3);

    expect(result).toMatchObject({ ok: false });
    expect(!result.ok && result.error).toMatch(/never read \(you have not read this file\)/);
  });

  it('rejects lines outside what was read', () => {
    const result = cite('src/routes/users.js', 18, 25);

    expect(!result.ok && result.error).toMatch(/line 21 was never read \(you read lines 1-10, 11-20\)/);
  });

  it('rejects an excerpt that is not in the cited lines', () => {
    expect(cite('src/routes/users.js', 3, 4, 'code line 3 code line 4')).toMatchObject({ ok: true });
    expect(cite('src/routes/users.js', 3, 4, 'db.query(`SELECT * FROM users`)')).toMatchObject({ ok: false });
  });
});
