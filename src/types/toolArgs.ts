import type { z } from 'zod';
import type { ListDirArgsSchema, ReadFileArgsSchema, RecordObservationArgsSchema, SubmitReportArgsSchema } from '../schemas/toolArgs';

export type ListDirArgs = z.infer<typeof ListDirArgsSchema>;
export type ReadFileArgs = z.infer<typeof ReadFileArgsSchema>;
export type RecordObservationArgs = z.infer<typeof RecordObservationArgsSchema>;
export type SubmitReportArgs = z.infer<typeof SubmitReportArgsSchema>;
