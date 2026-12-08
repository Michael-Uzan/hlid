export const MAX_OBSERVATIONS = 5;

export const WRAP_UP_STEPS_LEFT = 2;
export const WRAP_UP_BUDGET_SHARE = 0.8; // send the wrap-up prompt once 80% of the budget is spent

// Real tokenizers average ~4 chars/token on code; 3 overestimates on purpose (budget safety).
export const CHARS_PER_TOKEN_ESTIMATE = 3;

export const PRE_SCAN = {
  maxDepth: 4,
  maxFiles: 2000,
  maxListedInPrompt: 300,
  topExtensions: 10,
} as const;

export const MANIFEST_FILES: ReadonlySet<string> = new Set([
  'package.json', 'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml',
  'requirements.txt', 'pyproject.toml', 'Pipfile', 'poetry.lock',
  'go.mod', 'Cargo.toml', 'pom.xml', 'build.gradle', 'Gemfile', 'composer.json',
  'Dockerfile', 'docker-compose.yml', 'docker-compose.yaml', 'Makefile',
]);
