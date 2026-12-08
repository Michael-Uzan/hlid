import type { AttackSurface, AttackSurfaceInput, GroundedClaim, GroundedClaimInput, GroundingOutcome } from '../types/report';
import type { ReadLogEntry } from '../types/state';
import { validateEvidenceGrounded } from './validateEvidenceGrounded';

const shorten = (text: string): string => (text.length > 60 ? `${text.slice(0, 60)}…` : text);

function groundClaims(
  claims: GroundedClaimInput[],
  readLog: ReadLogEntry[],
  label: string,
): GroundingOutcome<GroundedClaim[]> {
  const value: GroundedClaim[] = [];
  const errors: string[] = [];

  claims.forEach((claim, index) => {
    const result = validateEvidenceGrounded(claim.evidence, readLog);
    if (result.ok) {
      value.push({ ...claim, supportingCallIds: result.data });
    } else {
      errors.push(`${label}[${index}] "${shorten(claim.claim)}":\n${result.error}`);
    }
  });

  return { value, errors };
}

// Grounds every claim of the submitted attack surface map against what was actually read.
// Returns the grounded subset plus errors: the caller rejects on any error,
// but can keep the subset as a partial map if the run ends before a clean submit.
export function validateFinalReport(input: AttackSurfaceInput, readLog: ReadLogEntry[]): GroundingOutcome<AttackSurface> {
  const errors: string[] = [];
  const ground = (claims: GroundedClaimInput[], label: string): GroundedClaim[] => {
    const outcome = groundClaims(claims, readLog, label);
    errors.push(...outcome.errors);

    return outcome.value;
  };
  const { projectOverview: overview } = input;

  const value: AttackSurface = {
    projectOverview: {
      languages: ground(overview.languages, 'languages'),
      frameworksAndRuntimes: ground(overview.frameworksAndRuntimes, 'frameworksAndRuntimes'),
      howItRuns: ground(overview.howItRuns, 'howItRuns'),
    },
    entryPoints: ground(input.entryPoints, 'entryPoints'),
    trustBoundaries: ground(input.trustBoundaries, 'trustBoundaries'),
    secretsAndConfig: ground(input.secretsAndConfig, 'secretsAndConfig'),
    dependencies: ground(input.dependencies, 'dependencies'),
  };

  return { value, errors };
}
