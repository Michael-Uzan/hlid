export const MD_HEADING = {
  attackSurface: '## 1. Attack surface map',
  observations: '## 2. Observations',
  checked: '## 3. What was checked',
  runRecord: '## 4. Run record',
  projectOverview: '### Project overview',
  surface: '### Attack surface',
} as const;

export const MD_SECTION_TITLE = {
  languages: 'Languages',
  frameworksAndRuntimes: 'Frameworks and runtimes',
  howItRuns: 'How it runs',
  entryPoints: 'Entry points',
  trustBoundaries: 'Trust boundaries',
  secretsAndConfig: 'Secrets and configuration',
  dependencies: 'Dependencies',
} as const;

export const MD_TEXT = {
  titlePrefix: '# Security review:',
  traceNote:
    '> Every claim cites lines the agent read with `read_file`. The `tool-N` ids point to those calls in `trajectory.jsonl`.',
  completed: 'Completed',
  stoppedEarly: 'Stopped early',
  costUnknown: 'unknown (model not in price table)',
  noClaims: 'None found in the code that was read.',
  noAttackSurface: 'No attack surface map: the run stopped before one was submitted. See the run record.',
  noObservations: 'Nothing notable stood out. See "What was checked" for what was reviewed and why.',
  noCheckedAreas: 'The run stopped before the agent reported what it checked.',
  noFailures: 'No failures.',
} as const;
