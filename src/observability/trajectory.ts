import { appendFileSync, writeFileSync } from 'node:fs';
import type { CallKind, TrajectoryEvent, TrajectoryEventInput, TrajectoryRecorder } from '../types/trajectory';

// Sync append on purpose: every event is on disk before the next step,
// so a crash or kill mid-run still leaves a complete trajectory up to that point.
export class JsonlTrajectory implements TrajectoryRecorder {
  private seq = 0;
  private callCount = 0;

  constructor(private readonly filePath: string) {
    writeFileSync(filePath, '');
  }

  newCallId(kind: CallKind): string {
    this.callCount += 1;

    return `${kind}-${this.callCount}`;
  }

  record(event: TrajectoryEventInput): void {
    const line: TrajectoryEvent = { seq: this.seq, timestamp: new Date().toISOString(), ...event };
    this.seq += 1;
    appendFileSync(this.filePath, `${JSON.stringify(line)}\n`);
  }
}
