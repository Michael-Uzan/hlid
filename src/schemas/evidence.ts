import { z } from 'zod';

const lineRangeIsOrdered = (e: { startLine: number; endLine: number }): boolean =>
  e.endLine >= e.startLine;

const lineRangeError = { error: 'endLine must be >= startLine', path: ['endLine'] };

export const EvidenceSchema = z
  .object({
    filePath: z.string().min(1).describe('Workspace-relative path, e.g. src/server.ts'),
    startLine: z.int().positive().describe('1-based first line'),
    endLine: z.int().positive().describe('1-based last line (inclusive)'),
    excerpt: z.string().max(500).optional().describe('Short snippet copied verbatim from those lines'),
  })
  .refine(lineRangeIsOrdered, lineRangeError);

// Filled by Hlid after grounding, never by the LLM.
export const SupportingCallIdsSchema = z.array(z.string().min(1)).min(1);
