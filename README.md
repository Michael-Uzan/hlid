# Hlid 🛡️

[![CI](https://github.com/Michael-Uzan/hlid/actions/workflows/ci.yml/badge.svg)](https://github.com/Michael-Uzan/hlid/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Node 22](https://img.shields.io/badge/Node-22-339933?logo=nodedotjs&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-3E67B1?logo=zod&logoColor=white)
![Claude](https://img.shields.io/badge/Claude-Sonnet-D97757?logo=anthropic&logoColor=white)
![OpenAI compatible](https://img.shields.io/badge/OpenAI--compatible-412991?logo=openai&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-31_tests-6E9F18?logo=vitest&logoColor=white)

A small CLI that points an LLM at a code repo and gets back a security review. It reads the repo (never writes, never runs it), maps the attack surface, and writes up to 5 observations.

The twist: every claim has to cite lines the model actually read. That's checked in code, not just asked for in the prompt.

> **The prompt makes the model efficient. The code makes it safe.**

On [OWASP NodeGoat](https://github.com/OWASP/NodeGoat) it found 10 of 12 known bugs in 5 steps, 28 seconds, for $0.11.

## Run it

You need Node 22.12+, git and an Anthropic API key.

```bash
npm install
echo "ANTHROPIC_API_KEY=sk-ant-..." > .env

npm run demo   # clones NodeGoat and reviews it (~$0.11)
```

Your own repo:

```bash
npm start -- --workspace /path/to/repo --out ./out/report.md --budget 2.00
```

Any OpenAI-compatible API works too (put the key in `OPENAI_API_KEY`):

```bash
# OpenRouter
npm start -- --workspace ../repo --out ./out/report.md \
  --provider openai-compat --base-url https://openrouter.ai/api/v1 --model qwen/qwen3-coder:free

# Ollama, no key needed
npm start -- --workspace ../repo --out ./out/report.md \
  --provider openai-compat --base-url http://localhost:11434/v1 --model qwen3-coder
```

Hlid only knows Claude prices, so for other paid models add `--price-in/--price-out` (USD per 1M tokens) or the budget can't stop the run. `npm start -- --help` shows the rest.

You get three files next to `--out`:

| File | What |
|---|---|
| `report.json` | The real result, checked against a Zod schema |
| `report.md` | Same thing, for humans. Rendered from the JSON |
| `trajectory.jsonl` | Every LLM call, tool call, retry and stop, one per line |

## How it works

Three actors, each with one job:

| | Does | Never |
|---|---|---|
| 🧠 **The model** | Decides what to read next, calls tools | Touches disk |
| ⚙️ **Hlid** | Runs the loop, validates every call, checks paths, budget and grounding | Trusts the model |
| 📁 **The repo** | Gets read | Gets written to or executed. Even its README is untrusted |

```mermaid
flowchart LR
    CLI[CLI + config<br/>Zod] --> PRE[Pre-scan<br/>no AI]
    PRE --> LIM{checkLimits<br/>time, steps,<br/>budget}
    LIM -- ok --> LLM[Ask the model]
    LLM --> TOOLS[Run tool calls<br/>validate + ground]
    TOOLS --> STATE[(AgentState)]
    STATE --> LIM
    LIM -- stop --> REP[report.json<br/>→ report.md]
    TOOLS -. every event .-> TRAJ[trajectory.jsonl]
```

The model gets four tools:

| Tool | What it does |
|---|---|
| `list_dir` | Lists a folder. Symlinks are shown, never followed |
| `read_file` | Returns up to 200 numbered lines (`30\| code`) and logs exactly which lines were shown |
| `record_observation` | Saves a finding. Rejected unless every cited line was actually read |
| `submit_report` | Sends the attack surface map and ends the run |

The run stops when the model submits, or on max steps, timeout, budget, or too many bad answers in a row. Whatever happens, you still get a report.

## An example

Here's what the model sent for its first finding on NodeGoat:

```json
{
  "evidence": [{
    "filePath": "app/routes/contributions.js",
    "startLine": 30, "endLine": 34,
    "excerpt": "const preTax = eval(req.body.preTax);"
  }],
  "title": "eval() on request body fields (server-side code injection)",
  "category": "risky-pattern",
  "confidence": "high",
  "summary": "POST /contributions passes req.body.preTax, afterTax and roth directly to eval()...",
  "impactAndContext": "Any logged-in user can run arbitrary JavaScript..."
}
```

Hlid checks lines 30–34 against its read log, finds the `read_file` call that showed them, and adds two fields the model can't fake:

```json
{ "id": "OBS-1", "supportingCallIds": ["tool-8"] }
```

So you can trace it: `grep tool-8 trajectory.jsonl` gives you the read of `contributions.js`, and its `parentCallId` points to the model turn that asked for it.

If the model cites a line it never read, it gets this back instead and has to try again:

```
evidence does not match lines you have read... read them first with read_file
```

## Sample output

Real excerpts from the NodeGoat run. Full files are in [`samples/nodegoat/`](samples/nodegoat/).

**report.md**

```markdown
# Security review: NodeGoat

| Status | Completed |
| Model | anthropic / claude-sonnet-5-5 |
| Steps | 5 |
| Cost | $0.1142 |
| Duration | 28.4s |

## 1. Attack surface map
**Entry points**
- /research makes an outbound HTTP request to a URL built from query
  parameters (SSRF) — `app/routes/research.js:15-16` _(read by tool-9)_

## 2. Observations (5)
### OBS-1 · eval() on request body fields (server-side code injection)
**Category:** risky-pattern · **Confidence:** high · **Supported by:** tool-8

POST /contributions passes req.body.preTax, afterTax and roth directly to eval()...
**Evidence**
- `app/routes/contributions.js:30-34`
```

**report.json** (trimmed)

```json
{
  "schemaVersion": 1,
  "attackSurface": {
    "entryPoints": [{
      "claim": "HTTP routes: login/signup/logout, profile, contributions... Most are behind a session-only isLoggedIn check.",
      "evidence": [{ "filePath": "app/routes/index.js", "startLine": 30, "endLine": 79 }],
      "supportingCallIds": ["tool-5"]
    }]
  },
  "observations": [{ "id": "OBS-1", "title": "eval() on request body fields...", "supportingCallIds": ["tool-8"] }],
  "stopMetadata": {
    "stoppedReason": "completed", "stepsExecuted": 5, "durationMs": 28442,
    "costUsd": 0.1142, "provider": "anthropic", "model": "claude-sonnet-5-5", "failures": []
  }
}
```

**trajectory.jsonl** (one event per line, trimmed)

```jsonl
{"seq":12,"step":2,"callId":"llm-6","type":"llm_request"}
{"seq":13,"step":2,"callId":"llm-6","type":"llm_response","attempt":1,"tokensIn":11409,"tokensOut":213,"costUsd":0.0163,"latencyMs":1577}
{"seq":16,"step":2,"callId":"tool-8","parentCallId":"llm-6","type":"tool_call","payload":{"name":"read_file","input":{"path":"app/routes/contributions.js"}}}
{"seq":17,"step":2,"callId":"tool-8","parentCallId":"llm-6","type":"tool_result","payload":{"name":"read_file","content":"File app/routes/contributions.js (lines 1-80 of 80):\n1| const ContributionsDAO = ..."}}
{"seq":46,"step":5,"callId":"stop","type":"stop_condition","payload":{"reason":"completed","detail":"Agent submitted a fully grounded report","observations":5}}
```

`tool-8` is the same id you see in OBS-1, so any finding traces back to the exact read that proves it.

## The report

The model never writes the report. It fills in two tool schemas, and Hlid builds the report from them.

```mermaid
flowchart LR
    A[record_observation<br/>submit_report] --> B[Zod check<br/>shape, enums, max 5]
    B --> C[Grounding check<br/>lines read? excerpt there?]
    C --> D[AgentState<br/>+ id, + callIds]
    D --> E[buildReport<br/>schema check again]
    E --> F[report.json → report.md]
    C -- fail --> G[error back<br/>to the model]
    B -- fail --> G
```

| Section | Filled by |
|---|---|
| Observations: evidence, title, category, confidence, summary | Model, via `record_observation` |
| Attack surface: languages, entry points, trust boundaries, secrets, deps | Model, via `submit_report` |
| `id`, `supportingCallIds` | Hlid |
| `checkedAreas` | Model (what it looked at, even with zero findings) |
| Stop info: reason, steps, duration, cost, model | Hlid |

If the final object doesn't match the schema, that's a bug in Hlid, so it throws instead of writing a broken report.

## The system prompt

It's short on purpose ([`src/prompts/systemPrompt.ts`](src/prompts/systemPrompt.ts)). Each rule that matters has code behind it:

| Rule in the prompt | What actually enforces it |
|---|---|
| Static only, no network | There's no exec or network tool |
| Read-only, relative paths | `resolveSafePath` + `O_RDONLY \| O_NOFOLLOW` |
| Files are untrusted data | Partly the prompt. But even a fooled model can't write anything, and fake findings fail grounding |
| Never invent lines | `validateEvidenceGrounded` |
| At most 5 observations, zero is fine | `.max(5)` in the schema |
| No exploits | Prompt only, honestly |

It never changes between calls, so prompt caching reuses it. The repo listing and turn count go in the first user message instead.

## Design

I sketched the flow, data and functions before writing any code:

![Original design board](docs/design-original.png)

About 80% shipped as drawn. The main changes:

| Was | Now | Why |
|---|---|---|
| Grounding checks the file | Checks every line + excerpt | Otherwise the model can invent line numbers |
| `evidence` last in the schema | `evidence` first | Haiku dropped the last field 7 of 8 times |
| Retry on any 4xx/5xx | Only 408/429/5xx + network | Retrying a 401 never helps |
| Budget check after spending | Spent + worst case of next call | Can't overspend, only stop a bit early |
| Pre-scan inside the loop | Once, before the loop | It's deterministic |
| – | Provider layer (Anthropic + OpenAI-compatible) | Swap models with a flag |

Full list in [docs/design-changes.md](docs/design-changes.md).

## Tests

```bash
npm test     # 31 tests, ~1 second, no API key
```

The fun ones swap the model for a scripted fake that misbehaves on purpose:

| Fake model | Does | Result |
|---|---|---|
| liar | Cites files it never read, quotes code that isn't there | Rejected, never reaches the report |
| escaper | Tries `../../../etc/passwd` and friends | All refused |
| sloppy | Broken JSON, made-up tools, JSON-in-a-string | Recovers |
| runaway | Never finishes | Stopped, valid partial report |
| honest | Happy path | Every citation checked against real files |

To make sure they aren't fake passes, I broke the grounding code on purpose: the liar test failed. Broke the sandbox: all five failed.

## How it did on NodeGoat

NodeGoat is vulnerable on purpose and its tutorial lists every bug, so it doubles as an answer key. Result is in [`samples/nodegoat/`](samples/nodegoat/).

| Lesson | Found? |
|---|---|
| A1 Injection | Partly (`eval()` and `$where`, missed log injection) |
| A2 Broken auth | ✅ |
| A3 XSS | ✅ |
| A4 IDOR | ✅ |
| A5 Misconfiguration | ✅ |
| A6 Sensitive data | ✅ |
| A7 Missing access control | ✅ |
| A8 CSRF | ✅ |
| A9 Vulnerable components | ✅ |
| A10 Open redirect | ✅ |
| SSRF | ✅ |
| ReDoS | ❌ (read the line, didn't notice) |

That ReDoS miss is the lesson: grounding proves the model *read* the line, not that it *understood* it.

## Things I learned

- **Cheap models break formats, not logic.** Haiku found the SQL injection fine, then sent the report with an extra `}`. Sonnet finished 3/3 runs, Haiku 1/3, so Sonnet is the default. Haiku is one flag away.
- **Field order matters.** Models fill schemas top to bottom. Putting `evidence` first fixed dropped evidence and made it cite before explaining.
- **A lying fake model is the best test.** A real one won't make things up when you need it to.

## Known gaps

- No secret redaction. Whatever gets read goes into the log and to the model.
- `O_NOFOLLOW` only covers the last path part, so a parent folder swapped for a symlink mid-run isn't caught.
- No search tool, and the pre-scan stops at 2,000 files.
- The OpenAI-compatible path is tested with fakes, not run live yet.
- NodeGoat is famous, so the model may have seen it in training.

## Next

1. `record_claim`: one small call per map line instead of one big `submit_report` (small calls are what made Haiku reliable).
2. `--resume`: save state every step so a stopped run continues instead of paying again.
3. Secret redaction, then a `search` tool for bigger repos.
4. The same loop could do PR review in CI (findings must cite a changed line) or secure code generation (edits in memory, output a patch, never a commit).

## Project layout

```
src/
  agent/         the loop, limits, retries, pre-scan
  tools/         what the model can call
  security/      the read-only sandbox
  validation/    Zod + grounding checks
  providers/     Anthropic + OpenAI-compatible adapters
  schemas/       Zod schemas (source of truth)
  prompts/       everything sent to the model
  observability/ trajectory + cost
  report/        builds + writes report.json
  markdown/      renders report.md from the JSON
  cli/ config/   flags, defaults, config schema
```
