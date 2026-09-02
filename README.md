# ⚡ Nova Koola10 Agent

**Autonomous personal AI operator** — give it an open-ended task and it plans, uses tools (shell, files, web, browser, computer, GitHub, etc.), iterates, and delivers finished work.

Built as a self-hosted, low-cost alternative to cloud agents like Manus, now upgraded with a stronger personal-agent personality and max-capability defaults.

```
you:  nova "audit this repo and write a summary report"
                │
                ▼
          Agent loop
     plan → act → observe → repeat
                │
     tools + final report in output/
```

## Quick start

```bash
# 1. Install (Node 20+)
npm install

# 2. Configure
cp env.example .env
# Edit .env — recommended: Gemini key from aistudio.google.com

# 3. Build & run
npm run build
nova "List the files in this repo and summarize what the project does"

# or without building:
npm run dev -- "your task here"
```

### Try it instantly (no API key)

```bash
nova --mock "explore this directory and write a summary"
```

## Recommended maximum-power setup

1. Get a free Gemini API key from [aistudio.google.com](https://aistudio.google.com/apikey).
2. In `.env`:

```bash
NOVA_PROVIDER=gemini
GEMINI_API_KEY=AIzaSy...
NOVA_MODEL=gemini-2.5-flash
NOVA_MAX_STEPS=40
```

Or use OpenRouter for multi-model access:

```bash
NOVA_PROVIDER=openai
OPENAI_API_KEY=sk-or-v1-...
NOVA_API_BASE=https://openrouter.ai/api/v1
NOVA_MODEL=google/gemini-2.5-pro
```

3. Enable connectors you need (GitHub, Postgres/Neon, Hugging Face, etc.).
4. Optional power-ups:
   - Browser: `npm install playwright && npx playwright install chromium`
   - Computer use (Linux): `sudo apt-get install -y xdotool`

## Nova UI (Manus-style web interface)

```bash
npm run build
npm run ui          # http://0.0.0.0:3000
```

The UI shows live steps, tool output, and the final report. Tasks can run concurrently.

## What makes Nova Koola10 Agent different

- Strong system prompt focused on **evidence-only** work and finishing the job
- Designed for real personal/operator use (memory files, clear reports, low drama)
- Easy path to Gemini (and other frontier models) via OpenRouter
- Full tool suite: shell, files, web, browser, computer use, GitHub, Postgres, Hugging Face, Stripe, Clawdbot

## Usage

```bash
nova "<task description>" [options]

  --mock              scripted brain (no API key)
  --model <name>      override model
  --max-steps <n>     override max loop iterations
  --verbose, -v       print full tool outputs
  --no-report         don't save output/last-report.md
  --list-tools        list available tools
  -h, --help
```

### Example tasks

```bash
nova "Audit this repo: find TODO/FIXME markers, list main entry points, write a summary to output/audit.md"
nova "Research the top open-source AI agent frameworks, compare them in a table, and save the report"
nova "Open https://news.ycombinator.com, summarize the top 5 stories, and save screenshots"
```

## Configuration reference

See `env.example` for the full list of variables.

| Variable | Purpose |
|---|---|
| `NOVA_PROVIDER` | `gemini` \| `deepseek` \| `anthropic` \| `openai` |
| `GEMINI_API_KEY` | Free Gemini key from [aistudio.google.com](https://aistudio.google.com/apikey) |
| `OPENAI_API_KEY` + `NOVA_API_BASE` | Use with OpenRouter for multi-model access |
| `NOVA_MODEL` | Model id (e.g. `gemini-2.5-flash`, `google/gemini-2.5-pro`) |
| `NOVA_MAX_STEPS` | Max agent loop iterations (default now 40) |
| `GITHUB_TOKEN`, `DATABASE_URL`, etc. | Enable optional connectors |

## License

MIT
