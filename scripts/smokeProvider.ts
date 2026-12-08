// Usage: npm run smoke -- <provider> <model> [baseUrl]
// e.g.   npm run smoke -- anthropic claude-haiku-5-5
//        npm run smoke -- openai-compat qwen/qwen3-coder:free https://openrouter.ai/api/v1
import 'dotenv/config';
import { ProviderNameSchema } from '../src/config/configSchema';
import { createProvider } from '../src/providers/registry';
import { ListDirArgsSchema } from '../src/schemas/toolArgs';
import { toToolInputSchema } from '../src/utils/toolSchema';

const [providerArg, model = 'claude-haiku-5-5', baseUrl] = process.argv.slice(2);
const provider = createProvider({ provider: ProviderNameSchema.parse(providerArg ?? 'anthropic'), model, baseUrl });

const listDir = {
  name: 'list_dir',
  description: 'List the entries of a workspace directory.',
  inputSchema: toToolInputSchema(ListDirArgsSchema),
};

const started = Date.now();
const response = await provider.complete({
  system: 'You explore code repositories using tools.',
  messages: [{ role: 'user', content: 'List the root directory of the workspace.' }],
  tools: [listDir],
  maxOutputTokens: 1024,
});
const { raw: _raw, ...normalized } = response;

console.log(`${provider.name} / ${provider.model} in ${Date.now() - started}ms`);
console.log(JSON.stringify(normalized, null, 2));
