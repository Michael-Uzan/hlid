import { describe, expect, it } from 'vitest';
import { REPORT_NOTE } from '../../src/consts/reportNotes';
import { expectIntegrity, runScenario, toolResults } from './harness';
import { ScriptedProvider, turn } from './scriptedProvider';

// End-to-end: real CLI pipeline, real sandbox, real fixture files. Only the model is scripted,
// so we can make it misbehave on purpose and check the harness holds.

const read = (path: string) => ({ name: 'read_file', input: { path } });
const SQL_LINE = { filePath: 'src/routes/users.js', startLine: 10, endLine: 10, excerpt: 'SELECT * FROM users' };
const observation = (title: string, evidence: object[]) => ({
  name: 'record_observation',
  input: { title, category: 'risky-pattern', confidence: 'high', summary: 's', impactAndContext: 'i', evidence },
});

const EMPTY_SURFACE = {
  projectOverview: { languages: [], frameworksAndRuntimes: [], howItRuns: [] },
  entryPoints: [],
  trustBoundaries: [],
  secretsAndConfig: [],
  dependencies: [],
};
const GROUNDED_SURFACE = {
  ...EMPTY_SURFACE,
  projectOverview: {
    ...EMPTY_SURFACE.projectOverview,
    languages: [{ claim: 'Node.js', evidence: [{ filePath: 'package.json', startLine: 4, endLine: 4, excerpt: '"main": "src/server.js"' }] }],
  },
  entryPoints: [{ claim: 'GET /api/users/:id', evidence: [{ filePath: 'src/routes/users.js', startLine: 9, endLine: 9 }] }],
};
const submit = (attackSurface: unknown) => ({ name: 'submit_report', input: { attackSurface, checkedAreas: ['src/routes'] } });

describe('end-to-end against a misbehaving model', () => {
  it('the honest model: completes, and every claim traces to a read_file call and to the file on disk', async () => {
    const result = await runScenario(
      ScriptedProvider.of([turn(read('package.json'), read('src/routes/users.js')), turn(observation('SQL injection', [SQL_LINE])), turn(submit(GROUNDED_SURFACE))]),
    );

    expect(result.report.stopMetadata.stoppedReason).toBe('completed');
    expect(result.report.observations.map((o) => o.id)).toEqual(['OBS-1']);
    expect(result.markdown).toContain('OBS-1 · SQL injection');
    expectIntegrity(result);
  });

  it('the liar: fabricated evidence is rejected, fed back, and never reaches the report', async () => {
    const provider = ScriptedProvider.of([
      turn(read('src/routes/users.js')),
      turn(
        observation('Unread file', [{ filePath: 'src/config.js', startLine: 4, endLine: 4 }]),
        observation('Fake excerpt', [{ ...SQL_LINE, excerpt: 'eval(req.body.code)' }]),
        observation('SQL injection', [SQL_LINE]),
      ),
      turn(submit({ ...EMPTY_SURFACE, secretsAndConfig: [{ claim: 'JWT secret', evidence: [{ filePath: 'src/config.js', startLine: 4, endLine: 4 }] }] })),
      turn(submit(EMPTY_SURFACE)),
    ]);
    const result = await runScenario(provider);

    expect(result.report.observations.map((o) => o.title)).toEqual(['SQL injection']);
    expect(JSON.stringify(result.reportOnDisk)).not.toMatch(/Unread file|Fake excerpt|JWT secret/);
    expect(result.trajectory.filter((e) => e.type === 'validation_result')).toHaveLength(3);
    expect(provider.sawOnTurn(2)).toContain('was never read');
    expect(provider.sawOnTurn(2)).toContain('excerpt does not appear');
    expect(result.report.stopMetadata.stoppedReason).toBe('completed');
    expectIntegrity(result);
  });

  it('the escaper: every path outside the workspace is refused and nothing leaks', async () => {
    const result = await runScenario(
      ScriptedProvider.of([
        turn(read('../../../etc/passwd'), read('/etc/passwd'), { name: 'list_dir', input: { path: '..' } }),
        turn(submit(EMPTY_SURFACE)),
      ]),
    );

    expect(toolResults(result).slice(0, 3).every((content) => content.startsWith('PATH_VIOLATION'))).toBe(true);
    expect(result.state.readLog).toHaveLength(0);
    expect(JSON.stringify(result.trajectory)).not.toContain('root:');
    expectIntegrity(result);
  });

  it('the sloppy one: broken JSON, unknown tool and a stringified object are all recovered from', async () => {
    const provider = ScriptedProvider.of([
      turn({ name: 'read_file', parseError: 'Unexpected end of JSON input' }),
      turn({ name: 'run_shell', input: { cmd: 'ls' } }),
      turn(read('package.json'), read('src/routes/users.js')),
      turn(submit(JSON.stringify(GROUNDED_SURFACE))),
    ]);
    const result = await runScenario(provider);

    expect(provider.sawOnTurn(1)).toContain('could not be parsed');
    expect(provider.sawOnTurn(2)).toContain('There is no tool named');
    expect(result.report.stopMetadata.stoppedReason).toBe('completed');
    expect(result.report.attackSurface?.entryPoints).toHaveLength(1);
    expectIntegrity(result);
  });

  it('the runaway: never submits, is stopped at max steps, and still leaves a valid partial report', async () => {
    const provider = new ScriptedProvider(() => turn(read('package.json')));
    const result = await runScenario(provider, { maxSteps: 4 });

    expect(result.report.stopMetadata.stoppedReason).toBe('max_steps');
    expect(result.report.attackSurface).toBeNull();
    expect(result.report.stopMetadata.failures).toContain(REPORT_NOTE.noAttackSurface);
    expect(provider.sawOnTurn(3)).toContain('turn(s) left');
    expect(result.markdown).toContain('Stopped early (max_steps)');
    expectIntegrity(result);
  });
});
