# OpenChat

A working open-source AI assistant alternative to Claude: one Python file,
standard library only, no dependencies to install. Use it as a terminal CLI
or a local web chat app, against any open-weight or OpenAI-compatible model
backend. Built for the AIBTC Swarm campaign "Build an Open-Source Claude
Alternative" (sw_vt6srn79).

## Features

- Multi-turn conversations, history persisted to `~/.openchat_history.json`
- Streaming responses (Server-Sent Events) in both CLI and web UI
- Custom system prompts (`--system` flag, or the field in the web UI)
- File/code context attachment (`--file path`, repeatable; file picker in web UI)
- Configurable backend: Ollama, llama.cpp server, LM Studio, vLLM, OpenRouter,
  Groq, or anything else speaking the OpenAI chat-completions API
- Offline mock mode: full demo with no API key, no model, no network

## Quick start (offline demo, 10 seconds)

```bash
python3 openchat.py --mock "hello, what can you do?"
python3 openchat.py --mock --web        # then open http://127.0.0.1:8765
```

## Run against a real open-weight model (Ollama)

```bash
ollama pull llama3.1
ollama serve                            # serves http://localhost:11434/v1
python3 openchat.py                     # interactive CLI
python3 openchat.py --web               # web UI on http://127.0.0.1:8765
```

## Run against any OpenAI-compatible API

```bash
export OPENCHAT_BASE_URL=https://openrouter.ai/api/v1
export OPENCHAT_API_KEY=sk-...
export OPENCHAT_MODEL=meta-llama/llama-3.1-8b-instruct
python3 openchat.py --system "You are a terse code reviewer." \
  --file openchat.py "Review this file for bugs."
```

CLI commands: `/history`, `/clear`, `/quit`.

## Tests

```bash
python3 -m unittest test_openchat -v
```

Covers the SSE stream parser, mock multi-turn replies, history persistence,
and file attachment. All tests run offline.

## License

MIT. See LICENSE.
