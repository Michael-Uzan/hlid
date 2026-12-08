# What changed from my design

Original: [Whimsical](https://whimsical.com/michael-s-workspace14/aspm-TcQcjk3hNBvwMUstUSrwvU) · [snapshot](design-original.png)

I reviewed the design with Claude Code while building it. These are the changes, and why each one was made.
🔴 = changed, ➕ = added. Anything not listed was kept as designed.

## Command and output
- 🔴 `--out ./outDir` is now `--out ./report.md`, so the path you pass is the report you read. The JSON and trajectory are written next to it.
- ➕ Hlid refuses to write `--out` inside the repo it's reviewing.

## Functions
- 🔴 **Pre-scan** runs once before the loop, not inside it.
- 🔴 **callLlmWithRetry** only retries 429, 5xx and network errors. Other 4xx (bad key, bad request) fail right away, since retrying won't fix them.
- 🔴 **validateLLMOutput** is one Zod check for every tool, inside a `defineTool` wrapper. ➕ It also unpacks nested objects that the model sent as a string.
- 🔴 **validateEvidenceGrounded** checks each line, not just the file, and checks that quoted code matches what the model saw.
- 🔴 **saveFindings** became the `record_observation` tool, checked when it's called. Max 5.
- 🔴 **logAICall** and **appendTrajectoryEvent** are now one trajectory recorder.
- 🔴 **checkRuntimeLimits** checks the budget against the worst case of the next call before making it. ➕ It also stops after too many bad answers in a row.
- ➕ `submit_report` tool, which is how the model says it's done.
- ➕ Provider layer: Anthropic, plus anything OpenAI-compatible, behind one interface.

## Config
- 🔴 `maxRetriesPerStep` is split into `maxHttpRetries` (5, for network/server errors) and `maxValidationRetries` (3, for bad model answers).
- 🔴 `maxTimeoutSec` is now `timeoutSec` (600).
- ➕ `provider`, `model`, `baseUrl`, `maxFileBytes`, `maxOutputTokens`, price override.
- ➕ Config is checked with Zod.

## Prompts
- ➕ The system prompt says file contents are untrusted. The demo repo has a prompt injection in it, and the agent reported it instead of following it.
- ➕ The opening prompt says the pre-scan file list isn't evidence.
- ➕ A nudge when the model answers without calling a tool.

## Data structures
- 🔴 **AttackSurfaceMap** entries are claims with evidence (`{ evidence, claim }`) instead of plain strings. Every claim should be traceable to code that was read.
- 🔴 **SecurityObservation**: `evidence` moved to the first field. Haiku kept dropping it when it was last. ➕ `supportingCallIds` is filled in by Hlid, never by the model.
- 🔴 **ValidatedReport**: ➕ `checkedAreas` (so zero findings still says what was looked at), ➕ `schemaVersion`. The map can be `null` if the run stopped early.
- 🔴 **StopMetadata**: a fixed list of stop reasons, plus `stopDetail`, duration, `costKnown`, provider, model and failures.
- 🔴 **TrajectoryEvent**: ➕ `seq`, `callId`, `parentCallId`, `attempt`. ➕ Event types `run_start` and `llm_error`.

## Tech
- ➕ Vitest for tests.
- 🔴 TypeScript is pinned to 6.0 (the ESLint plugin doesn't support 7 yet).
- 🔴 The default model is `claude-sonnet-5-5`. Haiku finished only 1 of 3 test runs.
