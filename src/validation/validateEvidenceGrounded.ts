import path from 'node:path';
import type { ValidationResult } from '../types/agent';
import type { Evidence } from '../types/report';
import type { ReadLogEntry } from '../types/state';

const normalizePath = (p: string): string =>
  path.posix.normalize(p.replaceAll('\\', '/')).replace(/^\.\//, '');

const squashSpaces = (text: string): string => text.replace(/\s+/g, ' ').trim();

const describeReads = (reads: ReadLogEntry[]): string =>
  reads.length === 0
    ? 'you have not read this file'
    : `you read lines ${reads.map((r) => `${r.startLine}-${r.endLine}`).join(', ')}`;

// The text of one line exactly as the model was shown it, or undefined if never read.
const lineSeen = (reads: ReadLogEntry[], line: number): string | undefined => {
  const read = reads.find((r) => r.startLine <= line && line <= r.endLine);

  return read?.lines[line - read.startLine];
};

function checkEvidence(evidence: Evidence, readLog: ReadLogEntry[]): ValidationResult<string[]> {
  const filePath = normalizePath(evidence.filePath);
  const reads = readLog.filter((r) => r.path === filePath);
  const where = `${filePath}:${evidence.startLine}-${evidence.endLine}`;
  const seen: string[] = [];

  // Every cited line must have been read (a range may span several reads).
  for (let line = evidence.startLine; line <= evidence.endLine; line++) {
    const text = lineSeen(reads, line);
    if (text === undefined) {
      return { ok: false, error: `${where}: line ${line} was never read (${describeReads(reads)})` };
    }
    seen.push(text);
  }
  if (evidence.excerpt && !squashSpaces(seen.join('\n')).includes(squashSpaces(evidence.excerpt))) {
    return { ok: false, error: `${where}: excerpt does not appear in those lines` };
  }
  const callIds = reads
    .filter((r) => r.startLine <= evidence.endLine && r.endLine >= evidence.startLine)
    .map((r) => r.callId);

  return { ok: true, data: callIds };
}

// Returns the trajectory callIds of the reads that prove the evidence.
export function validateEvidenceGrounded(evidence: Evidence[], readLog: ReadLogEntry[]): ValidationResult<string[]> {
  const errors: string[] = [];
  const callIds = new Set<string>();

  evidence.forEach((item, index) => {
    const result = checkEvidence(item, readLog);
    if (result.ok) {
      result.data.forEach((id) => callIds.add(id));
    } else {
      errors.push(`evidence[${index}] ${result.error}`);
    }
  });

  return errors.length > 0 ? { ok: false, error: errors.join('\n') } : { ok: true, data: [...callIds] };
}
