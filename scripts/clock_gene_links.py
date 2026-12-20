"""Extract exact source symbol matches. No nearest-gene or causal inference."""

import hashlib
import json
import sys
from pathlib import Path

import pandas as pd

STORE = Path(__file__).resolve().parents[1] / "data/private"


def extract(source):
    genes = json.loads((STORE / "genome.json").read_text(encoding="utf8"))["genes"]
    symbols = {g["symbol"] for g in genes}
    path = source / "unified_aging_clocks.parquet"
    frame = pd.read_parquet(
        path, columns=["gene_symbol", "feature_id", "clock_name", "modality"]
    )
    subset = frame[frame.gene_symbol.isin(symbols) & (frame.feature_id != "intercept")]
    links = []
    for (symbol, name, modality), group in subset.groupby(
        ["gene_symbol", "clock_name", "modality"]
    ):
        links.append(
            {
                "symbol": symbol,
                "clock": name,
                "modality": modality,
                "features": sorted(set(group.feature_id.dropna().astype(str))),
            }
        )
    output = STORE / "gene_links.json"
    temp = output.with_suffix(".tmp")
    temp.write_text(
        json.dumps(
            {"sha256": hashlib.sha256(path.read_bytes()).hexdigest(), "links": links}
        ),
        encoding="utf8",
    )
    temp.replace(output)
    print(len(links), "links", len({row["clock"] for row in links}), "clocks")


if __name__ == "__main__":
    extract(Path(sys.argv[1]))
