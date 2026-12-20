"""Read just the two LongevityClaw Parquet inputs with its own Python environment."""

import hashlib
import json
import sys
from pathlib import Path

import pandas as pd


def extract(folder):
    desc = folder / "clock_descriptions.parquet"
    models = folder / "unified_aging_clocks.parquet"
    hashes = {
        f.name: hashlib.sha256(f.read_bytes()).hexdigest() for f in (desc, models)
    }
    info = pd.read_parquet(desc)
    fields = pd.read_parquet(
        models, columns=["clock_name", "feature_id", "gene_symbol", "modality"]
    )
    if info.clock_name.duplicated().any() or set(info.clock_name) != set(
        fields.clock_name
    ):
        raise ValueError("Unmatched clock names or duplicates")
    groups = fields.groupby("clock_name")
    rows = []
    for x in info.itertuples(index=False):
        subset = groups.get_group(x.clock_name)
        intercept = (subset.feature_id == "intercept") | (
            subset.gene_symbol == "INTERCEPT"
        )
        rows.append(
            {
                "name": x.clock_name,
                "description": x.description,
                "year": int(x.year),
                "modality": x.modality,
                "citation": x.citation,
                "doi": x.doi,
                "reported": int(x.n_features),
                "indexed": int(subset.loc[~intercept, "feature_id"].nunique()),
                "intercepts": int(intercept.sum()),
                "row_count": len(subset),
                "model_modality": " / ".join(sorted(set(subset.modality))),
            }
        )
    return {"files": hashes, "entries": rows}


if __name__ == "__main__":
    print(json.dumps(extract(Path(sys.argv[1])), allow_nan=False))
