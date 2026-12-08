import { z } from 'zod';
import { EvidenceSchema, SupportingCallIdsSchema } from './evidence';

export const ObservationCategorySchema = z.enum([
  'missing-validation',
  'risky-pattern',
  'hardcoded-secret',
  'notable-absence',
  'other',
]);

export const ConfidenceSchema = z.enum(['low', 'medium', 'high']);

// evidence FIRST: models emit fields in schema order, and Haiku dropped a trailing evidence array
// in 7 of 8 calls. Evidence-first also means the model cites before it explains.
export const ObservationInputSchema = z.object({
  evidence: z.array(EvidenceSchema).min(1).max(5),
  title: z.string().min(1).max(200),
  category: ObservationCategorySchema,
  confidence: ConfidenceSchema,
  summary: z.string().min(1).max(1500),
  impactAndContext: z.string().min(1).max(1500),
});

export const ObservationSchema = ObservationInputSchema.extend({
  id: z.string().regex(/^OBS-\d+$/),
  supportingCallIds: SupportingCallIdsSchema,
});
