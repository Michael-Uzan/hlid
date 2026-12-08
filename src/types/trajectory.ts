import type { z } from 'zod';
import type { CALL_KIND } from '../consts/trajectory';
import type { TrajectoryEventSchema, TrajectoryEventTypeSchema } from '../schemas/trajectory';

export type TrajectoryEvent = z.infer<typeof TrajectoryEventSchema>;
export type TrajectoryEventType = z.infer<typeof TrajectoryEventTypeSchema>;
export type CallKind = (typeof CALL_KIND)[keyof typeof CALL_KIND];

// What callers pass in; seq and timestamp are filled by the recorder.
export type TrajectoryEventInput = Omit<TrajectoryEvent, 'seq' | 'timestamp'>;

export interface TrajectoryRecorder {
  newCallId(kind: CallKind): string;
  record(event: TrajectoryEventInput): void;
}
