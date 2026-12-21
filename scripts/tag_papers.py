"""Optional one-shot local catalog tagging. Never reads research projects."""

import json
from pathlib import Path
from urllib.request import ProxyHandler, Request, build_opener

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "apps/web"
MODEL = "qwen2.5:3b"
TAGS = ["aging", "chromatin", "histones", "other"]


def main():
    papers = json.loads((WEB / "src/papers.json").read_text(encoding="utf8"))
    local = build_opener(ProxyHandler({}))
    suggestions = []
    for paper in papers:
        payload = {
            "model": MODEL,
            "stream": False,
            "format": {
                "type": "object",
                "properties": {"tag": {"type": "string", "enum": TAGS}},
                "required": ["tag"],
            },
            "options": {"temperature": 0, "num_predict": 32},
            "prompt": "Pick the most specific subject tag for this public article title. Return a JSON object with tag. Title: "
            + paper["title"],
        }
        request = Request(
            "http://127.0.0.1:11434/api/generate",
            data=json.dumps(payload).encode(),
            headers={"Content-Type": "application/json"},
        )
        with local.open(request, timeout=120) as response:
            result = json.load(response)
        tag = json.loads(result["response"])["tag"]
        if tag not in TAGS:
            raise ValueError("Unexpected category")
        suggestions.append(
            {"pmid": paper["id"], "tag": tag, "model": MODEL, "status": "unreviewed"}
        )
    dest = ROOT / "data/private/paper-tags.json"
    dest.parent.mkdir(exist_ok=True, parents=True)
    dest.write_text(json.dumps(suggestions, indent=2), encoding="utf8")
    print(suggestions)


if __name__ == "__main__":
    main()
