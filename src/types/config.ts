import type { z } from 'zod';
import type { ConfigSchema, ProviderNameSchema } from '../config/configSchema';

export type Config = z.infer<typeof ConfigSchema>;
export type ProviderName = z.infer<typeof ProviderNameSchema>;
