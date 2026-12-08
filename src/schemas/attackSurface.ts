import { z } from 'zod';
import { EvidenceSchema, SupportingCallIdsSchema } from './evidence';

export const GroundedClaimInputSchema = z.object({
  evidence: z.array(EvidenceSchema).min(1).max(5), // first, like observations: cite, then claim
  claim: z.string().min(1).max(500),
});

export const GroundedClaimSchema = GroundedClaimInputSchema.extend({
  supportingCallIds: SupportingCallIdsSchema,
});

// Same shape for LLM input and stored report; only the claim type differs.
const makeAttackSurfaceSchema = <Claim extends z.ZodType>(claim: Claim) => {
  const claims = z.array(claim);

  return z.object({
    projectOverview: z.object({
      languages: claims,
      frameworksAndRuntimes: claims,
      howItRuns: claims,
    }),
    entryPoints: claims.describe('Network listeners, API routes, CLI args, file parsers'),
    trustBoundaries: claims.describe('Where untrusted data crosses into trusted code'),
    secretsAndConfig: claims.describe('How secrets and configuration are loaded and stored'),
    dependencies: claims.describe('Manifests, lockfiles, notable packages'),
  });
};

export const AttackSurfaceInputSchema = makeAttackSurfaceSchema(GroundedClaimInputSchema);
export const AttackSurfaceSchema = makeAttackSurfaceSchema(GroundedClaimSchema);
