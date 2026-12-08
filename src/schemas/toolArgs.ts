import { z } from 'zod';
import { AttackSurfaceInputSchema } from './attackSurface';
import { ObservationInputSchema } from './observation';

// .describe() texts are sent to the LLM as part of the tool definition.

export const ListDirArgsSchema = z.object({
  path: z.string().default('.').describe('Workspace-relative directory, "." for the root'),
});

export const ReadFileArgsSchema = z
  .object({
    path: z.string().min(1).describe('Workspace-relative file path'),
    startLine: z.int().positive().optional().describe('1-based, default 1'),
    endLine: z.int().positive().optional().describe('1-based inclusive, capped by maxLinesPerRead'),
  })
  .refine((a) => a.startLine === undefined || a.endLine === undefined || a.endLine >= a.startLine, {
    error: 'endLine must be >= startLine',
    path: ['endLine'],
  });

export const RecordObservationArgsSchema = ObservationInputSchema;

export const SubmitReportArgsSchema = z.object({
  checkedAreas: z
    .array(z.string().min(1))
    .min(1)
    .describe('What you inspected and why. Required even with zero observations.'),
  attackSurface: AttackSurfaceInputSchema,
});
