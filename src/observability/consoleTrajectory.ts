import { TRAJECTORY_EVENT } from '../consts/trajectory';
import type { CallKind, TrajectoryEventInput, TrajectoryRecorder } from '../types/trajectory';

const short = (value: unknown, max = 80): string => {
  const text = typeof value === 'string' ? value : JSON.stringify(value);

  return text.length > max ? `${text.slice(0, max)}…` : text;
};

const describe = (e: TrajectoryEventInput): string | null => {
  const p = e.payload;
  switch (e.type) {
    case TRAJECTORY_EVENT.toolCall:
      return `[step ${e.step}] ${String(p.name)} ${short(p.input)}`;
    case TRAJECTORY_EVENT.llmError:
      return `  ! LLM error: ${short(p.message)} (${p.willRetry ? 'retrying' : 'giving up'})`;
    case TRAJECTORY_EVENT.validationResult:
      return '  ✗ rejected, error sent back to the model';
    case TRAJECTORY_EVENT.stopCondition:
      return `stop: ${String(p.reason)} (${String(p.detail)})`;
    default:
      return null;
  }
};

// Decorator: same recorder, plus a one-line progress view on stderr (stdout stays clean).
export class ConsoleTrajectory implements TrajectoryRecorder {
  constructor(private readonly inner: TrajectoryRecorder) {
  }

  newCallId(kind: CallKind): string {
    return this.inner.newCallId(kind);
  }

  record(event: TrajectoryEventInput): void {
    this.inner.record(event);
    const line = describe(event);
    if (line) {
      process.stderr.write(`${line}\n`);
    }
  }
}
