import 'dotenv/config';
import { parseCli } from './cli/parseArgs';
import { loadConfig } from './config/loadConfig';
import { EXIT_CODE, USAGE } from './consts/cli';
import { STOP_REASON } from './consts/stopReasons';
import { ConsoleTrajectory } from './observability/consoleTrajectory';
import { createProvider } from './providers/registry';
import { runReview } from './runReview';
import type { TrajectoryRecorder } from './types/trajectory';

const fail = (message: string): number => {
  process.stderr.write(`hlid: ${message}\n\n${USAGE}\n`);

  return EXIT_CODE.usage;
};

async function main(argv: string[]): Promise<number> {
  const cli = parseCli(argv);
  if (!cli.ok) {
    return fail(cli.error);
  }
  if (cli.data.help) {
    process.stdout.write(`${USAGE}\n`);

    return EXIT_CODE.completed;
  }
  const loaded = loadConfig(cli.data);
  if (!loaded.ok) {
    return fail(`invalid options:\n${loaded.error}`);
  }
  const config = loaded.data;
  const provider = createProvider(config);
  const decorateTrajectory = (recorder: TrajectoryRecorder): TrajectoryRecorder => new ConsoleTrajectory(recorder);
  const { report, paths, state } = await runReview({ config, provider, decorateTrajectory });

  const meta = report.stopMetadata;
  const cost = meta.costKnown ? `$${meta.costUsd.toFixed(4)}` : 'unknown';
  process.stdout.write(
    `\n${report.observations.length} observation(s), ${state.step} steps, cost ${cost}\n` +
      `report:     ${paths.markdown}\njson:       ${paths.json}\ntrajectory: ${paths.trajectory}\n`,
  );

  return meta.stoppedReason === STOP_REASON.completed ? EXIT_CODE.completed : EXIT_CODE.partial;
}

main(process.argv.slice(2))
  .then((code) => {
    process.exitCode = code;
  })
  .catch((error: unknown) => {
    process.exitCode = fail(error instanceof Error ? error.message : String(error));
  });
