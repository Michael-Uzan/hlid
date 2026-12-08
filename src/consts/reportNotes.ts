export const REPORT_NOTE = {
  partialAttackSurface: 'Attack surface map comes from a rejected submission: only its grounded claims are kept.',
  noAttackSurface: 'Run stopped before an attack surface map was submitted.',
  unknownCost: 'Model has no price entry: cost is reported as 0 and the budget could not be enforced in dollars.',
  noStopDecision: 'Run ended without a stop decision',
} as const;
