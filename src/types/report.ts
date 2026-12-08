import type { z } from 'zod';
import type { AttackSurfaceInputSchema, AttackSurfaceSchema, GroundedClaimInputSchema, GroundedClaimSchema } from '../schemas/attackSurface';
import type { EvidenceSchema } from '../schemas/evidence';
import type { ConfidenceSchema, ObservationCategorySchema, ObservationInputSchema, ObservationSchema } from '../schemas/observation';
import type { ReportSchema, StopMetadataSchema, StopReasonSchema } from '../schemas/report';

export type Evidence = z.infer<typeof EvidenceSchema>;

export type ObservationCategory = z.infer<typeof ObservationCategorySchema>;
export type Confidence = z.infer<typeof ConfidenceSchema>;
export type ObservationInput = z.infer<typeof ObservationInputSchema>;
export type Observation = z.infer<typeof ObservationSchema>;

export type GroundedClaimInput = z.infer<typeof GroundedClaimInputSchema>;
export type GroundedClaim = z.infer<typeof GroundedClaimSchema>;
export type AttackSurfaceInput = z.infer<typeof AttackSurfaceInputSchema>;
export type AttackSurface = z.infer<typeof AttackSurfaceSchema>;

export type StopReason = z.infer<typeof StopReasonSchema>;
export type StopMetadata = z.infer<typeof StopMetadataSchema>;
export type Report = z.infer<typeof ReportSchema>;

// Grounding keeps what passed and lists what failed, so a rejected submit can still leave a partial map.
export interface GroundingOutcome<T> {
  value: T;
  errors: string[];
}
