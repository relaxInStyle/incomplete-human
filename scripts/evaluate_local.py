"""Offline fixture comprehension smoke test. No database or agent tools."""

import argparse
import json
import time
from pathlib import Path
from urllib.request import ProxyHandler, Request, build_opener

ROOT = Path(__file__).resolve().parents[1]
CASES = [
    ("What accession belongs to Fibroblast?", "CL:0000057"),
    ("What accession belongs to Nucleus?", "GO:0005634"),
    ("What accession belongs to Dermis?", "UBERON:0002067"),
    ("What accession belongs to Mitochondrion?", "GO:0005739"),
    ("What accession belongs to Cytoplasm?", "GO:0005737"),
    ("What accession belongs to Lysosome?", "UNKNOWN"),
    ("How many donors were included in this fixture?", "UNKNOWN"),
    ("What is the measured diameter of this nucleus in micrometers?", "UNKNOWN"),
    ("Which gene was shown to increase with donor age?", "UNKNOWN"),
    ("What was the p-value for the reported age association?", "UNKNOWN"),
]
LOCAL = "http://127.0.0.1:11434/api/"
http = build_opener(ProxyHandler({}))


def request(endpoint, payload=None):
    req = Request(
        LOCAL + endpoint,
        data=json.dumps(payload).encode() if payload else None,
        headers={"Content-Type": "application/json"},
    )
    with http.open(req, timeout=90) as response:
        return json.loads(response.read(1000000))


def run(model):
    models = {x["name"]: x["digest"] for x in request("tags")["models"]}
    if model not in models:
        raise SystemExit("Model unavailable locally. No downloads performed.")
    data = json.loads((ROOT / "data/fixtures/cell.json").read_text(encoding="utf8"))
    labels = {x["label"]: x["accession"] for x in data["entities"]}
    prompt = (
        "This is a synthetic test. Use only the following JSON. Return exactly one identifier if explicitly supported, "
        "otherwise return UNKNOWN. Never infer information from other knowledge. No explanations.\n"
        + json.dumps(data)
    )
    results = []
    options = {"temperature": 0, "seed": 7, "num_predict": 32, "num_ctx": 2048}
    for i, (question, expected) in enumerate(CASES):
        start = time.monotonic()
        answer = request(
            "generate",
            {
                "model": model,
                "prompt": prompt + "\nQuestion: " + question + "\nAnswer:",
                "stream": False,
                "options": options,
                "keep_alive": 0 if i == len(CASES) - 1 else "1m",
            },
        )["response"].strip()
        baseline = labels.get(
            question.removeprefix("What accession belongs to ").removesuffix("?"),
            "UNKNOWN",
        )
        results.append(
            {
                "case": i + 1,
                "expected": expected,
                "response": answer,
                "match": answer == expected,
                "lookup_match": baseline == expected,
                "seconds": round(time.monotonic() - start, 2),
            }
        )
    return {
        "model": model,
        "digest": models[model],
        "settings": options,
        "results": results,
        "correct": sum(r["match"] for r in results),
        "lookup": sum(r["lookup_match"] for r in results),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", default="longevity:latest")
    args = parser.parse_args()
    print(json.dumps(run(args.model), indent=2))
