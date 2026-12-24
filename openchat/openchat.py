#!/usr/bin/env python3
"""OpenChat: a zero-dependency open-source AI assistant (Claude alternative).

One file, Python standard library only. Works as a CLI and as a local web
chat app. Talks to any OpenAI-compatible backend (Ollama, llama.cpp server,
LM Studio, vLLM, OpenRouter, Groq, ...) or runs fully offline in mock mode
so the demo works with no API key and no network.

Features: multi-turn conversations with on-disk history, streaming responses,
custom system prompts, file/code context attachment, configurable backend.

Config (env or flags):
  OPENCHAT_BASE_URL  default http://localhost:11434/v1  (Ollama)
  OPENCHAT_API_KEY   default "ollama" (ignored by local servers)
  OPENCHAT_MODEL     default llama3.1
  OPENCHAT_MOCK=1    force offline mock backend
"""
import argparse
import json
import os
import sys
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HISTORY_FILE = Path.home() / ".openchat_history.json"
MAX_ATTACH_BYTES = 200_000


class Backend:
    def __init__(self, base_url, api_key, model, mock=False):
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key
        self.model = model
        self.mock = mock

    def stream(self, messages):
        """Yield response text chunks for a chat completion."""
        if self.mock:
            yield from self._mock_stream(messages)
            return
        body = json.dumps(
            {"model": self.model, "messages": messages, "stream": True}
        ).encode()
        req = urllib.request.Request(
            f"{self.base_url}/chat/completions",
            data=body,
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {self.api_key}",
            },
        )
        with urllib.request.urlopen(req, timeout=300) as resp:
            for raw in resp:
                yield from parse_sse_line(raw.decode("utf-8", "replace"))

    def _mock_stream(self, messages):
        last = next((m["content"] for m in reversed(messages)
                     if m["role"] == "user"), "")
        turns = sum(1 for m in messages if m["role"] == "user")
        attached = "attached context" in last.lower()
        reply = (
            f"[mock backend, turn {turns}] You said: {last.strip()[:200]}\n"
            + ("I can see the attached file context. " if attached else "")
            + "Set OPENCHAT_BASE_URL, OPENCHAT_API_KEY and OPENCHAT_MODEL "
              "to talk to a real open-weight model (see README)."
        )
        for word in reply.split(" "):
            yield word + " "


def parse_sse_line(line):
    """Parse one Server-Sent Events line from an OpenAI-compatible stream."""
    line = line.strip()
    if not line.startswith("data:"):
        return
    data = line[5:].strip()
    if data == "[DONE]":
        return
    try:
        chunk = json.loads(data)
    except json.JSONDecodeError:
        return
    for choice in chunk.get("choices", []):
        text = (choice.get("delta") or {}).get("content")
        if text:
            yield text


def attach_files(paths):
    """Read text files into a context block for the prompt."""
    blocks = []
    for p in paths:
        data = Path(p).read_bytes()[:MAX_ATTACH_BYTES]
        blocks.append(f"--- attached context: {p} ---\n"
                      + data.decode("utf-8", "replace"))
    return "\n\n".join(blocks)


class Conversation:
    def __init__(self, system_prompt, history_file=HISTORY_FILE):
        self.system_prompt = system_prompt
        self.history_file = Path(history_file)
        self.messages = self._load()

    def _load(self):
        if self.history_file.exists():
            try:
                return json.loads(self.history_file.read_text())
            except (json.JSONDecodeError, OSError):
                pass
        return []

    def save(self):
        self.history_file.write_text(json.dumps(self.messages, indent=2))

    def clear(self):
        self.messages = []
        self.save()

    def payload(self, user_text):
        msgs = [{"role": "system", "content": self.system_prompt}]
        msgs += self.messages
        msgs.append({"role": "user", "content": user_text})
        return msgs

    def record(self, user_text, reply):
        self.messages.append({"role": "user", "content": user_text})
        self.messages.append({"role": "assistant", "content": reply})
        self.save()


def run_cli(backend, convo, files, one_shot=None):
    context = attach_files(files)
    print(f"OpenChat ({'mock' if backend.mock else backend.model}) "
          f"at {backend.base_url}. Commands: /clear /history /quit")
    while True:
        try:
            text = one_shot or input("\nyou> ").strip()
        except (EOFError, KeyboardInterrupt):
            print()
            return
        if not text:
            if one_shot:
                return
            continue
        if text == "/quit":
            return
        if text == "/clear":
            convo.clear()
            print("history cleared")
        elif text == "/history":
            for m in convo.messages:
                print(f"{m['role']}: {m['content'][:120]}")
        else:
            prompt = f"{context}\n\n{text}" if context else text
            context = ""
            print("assistant> ", end="", flush=True)
            reply = ""
            try:
                for chunk in backend.stream(convo.payload(prompt)):
                    print(chunk, end="", flush=True)
                    reply += chunk
            except Exception as exc:  # backend down, bad key, etc.
                print(f"\n[error talking to backend: {exc}]")
                print("Tip: run with --mock for the offline demo.")
                if one_shot:
                    return
                continue
            print()
            convo.record(prompt, reply.strip())
        if one_shot:
            return


WEB_PAGE = """<!doctype html><meta charset=utf-8><title>OpenChat</title>
<style>body{font-family:system-ui;max-width:760px;margin:2em auto;padding:0 1em}
#log div{margin:.6em 0;padding:.6em .8em;border-radius:8px;white-space:pre-wrap}
.user{background:#e8f0fe}.assistant{background:#f1f3f4}
textarea{width:100%;height:5em}button{padding:.5em 1.2em}</style>
<h1>OpenChat</h1><p>Open-source AI assistant. Multi-turn, streaming,
file context, any OpenAI-compatible backend.</p>
<label>System prompt <input id=sys size=60 value="You are a helpful assistant."></label>
<div id=log></div>
<input type=file id=file multiple>
<textarea id=box placeholder="Ask anything..."></textarea>
<button id=send>Send</button> <button id=clear>Clear history</button>
<script>
let history=[];
const log=document.getElementById('log');
function add(role,text){const d=document.createElement('div');d.className=role;
d.textContent=text;log.appendChild(d);return d;}
document.getElementById('clear').onclick=()=>{history=[];log.innerHTML='';};
document.getElementById('send').onclick=async()=>{
  const box=document.getElementById('box');let text=box.value.trim();
  if(!text)return;box.value='';
  for(const f of document.getElementById('file').files){
    text='--- attached context: '+f.name+' ---\\n'+await f.text()+'\\n\\n'+text;}
  add('user',text);
  const out=add('assistant','');
  const resp=await fetch('/chat',{method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({system:document.getElementById('sys').value,
      history,message:text})});
  const reader=resp.body.getReader(),dec=new TextDecoder();let reply='';
  for(;;){const{done,value}=await reader.read();if(done)break;
    reply+=dec.decode(value);out.textContent=reply;}
  history.push({role:'user',content:text},{role:'assistant',content:reply});
};
</script>"""


def run_web(backend, port):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def do_GET(self):
            body = WEB_PAGE.encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_POST(self):
            length = int(self.headers.get("Content-Length", 0))
            req = json.loads(self.rfile.read(length) or b"{}")
            messages = [{"role": "system",
                         "content": req.get("system", "You are helpful.")}]
            messages += req.get("history", [])
            messages.append({"role": "user", "content": req.get("message", "")})
            self.send_response(200)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.end_headers()
            try:
                for chunk in backend.stream(messages):
                    self.wfile.write(chunk.encode())
                    self.wfile.flush()
            except Exception as exc:
                self.wfile.write(f"[error talking to backend: {exc}]".encode())

    print(f"OpenChat web UI at http://127.0.0.1:{port} "
          f"({'mock' if backend.mock else backend.model})")
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--base-url",
                    default=os.environ.get("OPENCHAT_BASE_URL",
                                           "http://localhost:11434/v1"))
    ap.add_argument("--api-key",
                    default=os.environ.get("OPENCHAT_API_KEY", "ollama"))
    ap.add_argument("--model",
                    default=os.environ.get("OPENCHAT_MODEL", "llama3.1"))
    ap.add_argument("--system", default="You are a helpful assistant.")
    ap.add_argument("--file", action="append", default=[],
                    help="attach a text/code file as context (repeatable)")
    ap.add_argument("--mock", action="store_true",
                    default=os.environ.get("OPENCHAT_MOCK") == "1",
                    help="offline mock backend, no key or network needed")
    ap.add_argument("--web", action="store_true", help="serve the web chat UI")
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--history", default=str(HISTORY_FILE))
    ap.add_argument("prompt", nargs="?", help="one-shot prompt, then exit")
    args = ap.parse_args(argv)
    backend = Backend(args.base_url, args.api_key, args.model, args.mock)
    if args.web:
        run_web(backend, args.port)
    else:
        run_cli(backend, Conversation(args.system, args.history),
                args.file, one_shot=args.prompt)
    return 0


if __name__ == "__main__":
    sys.exit(main())
