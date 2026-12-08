import { describe, expect, it } from 'vitest';
import { decodeStringifiedJson } from '../src/validation/decodeStringifiedJson';

describe('decodeStringifiedJson', () => {
  it('turns a JSON-encoded nested object back into an object, leaves plain strings alone', () => {
    const input = { attackSurface: '{"entryPoints": []}', checkedAreas: ['src'], path: 'src/a.ts', note: '{not json' };

    expect(decodeStringifiedJson(input)).toEqual({
      attackSurface: { entryPoints: [] },
      checkedAreas: ['src'],
      path: 'src/a.ts',
      note: '{not json',
    });
  });
});
