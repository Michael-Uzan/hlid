export const CLI_OPTIONS = {
  workspace: { type: 'string' },
  out: { type: 'string' },
  budget: { type: 'string' },
  provider: { type: 'string' },
  model: { type: 'string' },
  'base-url': { type: 'string' },
  'max-steps': { type: 'string' },
  timeout: { type: 'string' },
  'price-in': { type: 'string' },
  'price-out': { type: 'string' },
  help: { type: 'boolean', short: 'h' },
} as const;

export const USAGE = `Usage: hlid --workspace <repo> --out <report.md> [options]

Required:
  --workspace <dir>     Repository to review (mounted read-only)
  --out <file.md>       Report path; report.json and trajectory.jsonl are written next to it

Options:
  --budget <usd>        Hard spend limit for the run (default 2)
  --provider <name>     anthropic (default) | openai-compat
  --model <id>          Model id (default claude-sonnet-5-5; required for openai-compat)
  --base-url <url>      openai-compat server, e.g. https://openrouter.ai/api/v1
  --max-steps <n>       Max LLM turns (default 20)
  --timeout <sec>       Max run time (default 600)
  --price-in <usd>      USD per 1M input tokens, for models not in the price table
  --price-out <usd>     USD per 1M output tokens
  -h, --help            Show this help

Env: ANTHROPIC_API_KEY (anthropic) or OPENAI_API_KEY (openai-compat), or a .env file.`;

export const EXIT_CODE = {
  completed: 0,
  partial: 1, // stopped early (budget, steps, timeout, model errors): report still written
  usage: 2, // bad flags or config: nothing ran
} as const;
