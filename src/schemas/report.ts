import { z } from 'zod';
import { MAX_OBSERVATIONS } from '../consts/agent';
import { STOP_REASON } from '../consts/stopReasons';
import { AttackSurfaceSchema } from './attackSurface';
import { ObservationSchema } from './observation';

export const StopReasonSchema = z.enum(STOP_REASON);

export const StopMetadataSchema = z.object({
  stoppedReason: StopReasonSchema,
  stopDetail: z.string(),
  stepsExecuted: z.int().nonnegative(),
  durationMs: z.int().nonnegative(),
  costUsd: z.number().nonnegative(),
  costKnown: z.boolean(), // false = model has no price entry, cost counted as 0
  provider: z.string(),
  model: z.string(),
  failures: z.array(z.string()),
});

export const ReportSchema = z.object({
  schemaVersion: z.literal(1),
  generatedAt: z.iso.datetime(),
  workspace: z.string(),
  attackSurface: AttackSurfaceSchema.nullable(), // null = run stopped before submit_report
  observations: z.array(ObservationSchema).max(MAX_OBSERVATIONS),
  checkedAreas: z.array(z.string()),
  stopMetadata: StopMetadataSchema,
});
