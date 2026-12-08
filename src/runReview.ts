import path from 'node:path';
import { runAgent } from './agent/loop';
import { TRAJECTORY_EVENT } from './consts/trajectory';
import { JsonlTrajectory } from './observability/trajectory';
import { buildReport } from './report/buildReport';
import { outputPaths, prepareOutputDir, writeReport } from './report/writeOutputs';
import { openWorkspace } from './security/resolveSafePath';
import { buildToolRegistry } from './tools/registry';
import type { OutputPaths } from './types/cli';
import type { ReviewOptions, ReviewResult } from './types/review';

// Relative paths in the trajectory: no local home directory in files people share.
const relativePaths = (paths: OutputPaths): OutputPaths => {
  const relative = (p: string): string => path.relative(process.cwd(), p) || '.';

  return { dir: relative(paths.dir), markdown: relative(paths.markdown), json: relative(paths.json), trajectory: relative(paths.trajectory) };
};

// The whole pipeline, shared by the CLI and the end-to-end tests:
// workspace → output guard → agent loop → validated report → files on disk.
export async function runReview({ config, provider, decorateTrajectory }: ReviewOptions): Promise<ReviewResult> {
  const root = await openWorkspace(config.workspace);
  const paths = outputPaths(config.outFile);
  await prepareOutputDir(paths, root);

  const fileTrajectory = new JsonlTrajectory(paths.trajectory);
  const trajectory = decorateTrajectory ? decorateTrajectory(fileTrajectory) : fileTrajectory;
  const state = await runAgent({ config, root, provider, registry: buildToolRegistry(), trajectory });

  const report = buildReport(state, config, provider);
  await writeReport(paths, report);
  trajectory.record({ step: state.step, callId: 'render', type: TRAJECTORY_EVENT.renderOutput, payload: { ...relativePaths(paths) } });

  return { report, paths, state };
}
