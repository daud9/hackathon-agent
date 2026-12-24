import json
import tempfile
import unittest
from pathlib import Path

from openchat import Backend, Conversation, attach_files, parse_sse_line


class TestOpenChat(unittest.TestCase):
    def test_sse_parser(self):
        line = 'data: {"choices":[{"delta":{"content":"hi"}}]}'
        self.assertEqual(list(parse_sse_line(line)), ["hi"])
        self.assertEqual(list(parse_sse_line("data: [DONE]")), [])
        self.assertEqual(list(parse_sse_line(": keepalive")), [])
        self.assertEqual(list(parse_sse_line("data: not-json")), [])

    def test_mock_stream_is_multi_turn_aware(self):
        backend = Backend("http://x/v1", "k", "m", mock=True)
        msgs = [{"role": "user", "content": "first"},
                {"role": "assistant", "content": "ok"},
                {"role": "user", "content": "second question"}]
        out = "".join(backend.stream(msgs))
        self.assertIn("turn 2", out)
        self.assertIn("second question", out)

    def test_history_persists(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / "h.json"
            convo = Conversation("sys", path)
            convo.record("hello", "hi there")
            again = Conversation("sys", path)
            self.assertEqual(len(again.messages), 2)
            payload = again.payload("next")
            self.assertEqual(payload[0]["role"], "system")
            self.assertEqual(payload[-1]["content"], "next")

    def test_attach_files(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "code.py"
            p.write_text("print('x')")
            block = attach_files([str(p)])
            self.assertIn("attached context", block)
            self.assertIn("print('x')", block)


if __name__ == "__main__":
    unittest.main()
