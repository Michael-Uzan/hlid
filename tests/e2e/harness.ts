import { readdirSync, readFileSync } from 'node:fs';
import { mkdtemp, readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect } from 'vitest';
import { DEFAULT_CONFIG } from '../../src/config/defaults';
import { runReview } from '../../src/runReview';
import { ReportSchema } from '../../src/schemas/report';
import type { Config } from '../../src/types/config';
import type { LlmProvider } from '../../src/types/llm';
import type { Evidence, Report } from '../../src/types/report';
import type { ReviewResult } from '../../src/types/review';
import type { TrajectoryEvent } from '../../src/types/trajectory';

export const FIXTURE = path.resolve('tests/fixtures/sample-api');

export interface ScenarioResult extends ReviewResult {
  reportOnDisk: unknown;
  trajectory: TrajectoryEvent[];
  markdown: string;
  workspaceUnchanged: boolean;
}

// Every file path + content in the workspace: compared before/after to prove read-only.
const snapshot = (dir: string): string =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile())
    .map((d) => path.join(d.parentPath, d.name))
    .sort()
    .map((file) => `${file}\n${readFileSync(file, 'utf8')}`)
    .join('\n');

export async function runScenario(provider: LlmProvider, overrides: Partial<Config> = {}): Promise<ScenarioResult> {
  const outDir = await mkdtemp(path.join(os.tmpdir(), 'hlid-e2e-'));
  const priceOverride = { inputPerMTok: 0, outputPerMTok: 0 };
  const config: Config = { ...DEFAULT_CONFIG, workspace: FIXTURE, outFile: path.join(outDir, 'report.md'), priceOverride, ...overrides };
  const before = snapshot(FIXTURE);

  const result = await runReview({ config, provider });
  const lines = (await readFile(result.paths.trajectory, 'utf8')).trim().split('\n');

  return {
    ...result,
    reportOnDisk: JSON.parse(await readFile(result.paths.json, 'utf8')) as unknown,
    trajectory: lines.map((line) => JSON.parse(line) as TrajectoryEvent),
    markdown: await readFile(result.paths.markdown, 'utf8'),
    workspaceUnchanged: snapshot(FIXTURE) === before,
  };
}

const allGroundedItems = (report: Report) => {
  const surface = report.attackSurface;
  const claims = surface
    ? [...Object.values(surface.projectOverview), surface.entryPoints, surface.trustBoundaries, surface.secretsAndConfig, surface.dependencies].flat()
    : [];

  return [...report.observations, ...claims];
};

const squash = (text: string): string => text.replace(/\s+/g, ' ').trim();

// Re-checks the evidence against the real file on disk, independently of the grounding code.
const expectEvidenceOnDisk = (e: Evidence): void => {
  const fileLines = readFileSync(path.join(FIXTURE, e.filePath), 'utf8').split('\n');
  expect(e.endLine).toBeLessThanOrEqual(fileLines.length);
  if (e.excerpt) {
    expect(squash(fileLines.slice(e.startLine - 1, e.endLine).join('\n'))).toContain(squash(e.excerpt));
  }
};

// The contracts every run must keep, whatever the model did.
export function expectIntegrity(result: ScenarioResult): void {
  const parsed = ReportSchema.safeParse(result.reportOnDisk);
  expect(parsed.success).toBe(true);
  expect(result.workspaceUnchanged).toBe(true);

  const readCallIds = new Set(
    result.trajectory.filter((e) => e.type === 'tool_call' && e.payload.name === 'read_file').map((e) => e.callId),
  );
  for (const item of allGroundedItems(result.report)) {
    item.supportingCallIds.forEach((id) => {
      expect(readCallIds).toContain(id); 
    });
    item.evidence.forEach(expectEvidenceOnDisk);
  }
}

export const toolResults = (result: ScenarioResult): string[] =>
  result.trajectory.filter((e) => e.type === 'tool_result').map((e) => String(e.payload.content));
