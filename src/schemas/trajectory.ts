import { z } from 'zod';
import { TRAJECTORY_EVENT } from '../consts/trajectory';

export const TrajectoryEventTypeSchema = z.enum(TRAJECTORY_EVENT);

export const TrajectoryEventSchema = z.object({
  seq: z.int().nonnegative(),
  step: z.int().nonnegative(),
  callId: z.string(), // evidence links back to this id
  parentCallId: z.string().optional(),
  timestamp: z.iso.datetime(),
  type: TrajectoryEventTypeSchema,
  attempt: z.int().positive().optional(),
  payload: z.record(z.string(), z.unknown()),
  tokensIn: z.int().nonnegative().optional(),
  tokensOut: z.int().nonnegative().optional(),
  costUsd: z.number().nonnegative().optional(),
  latencyMs: z.int().nonnegative().optional(),
});
