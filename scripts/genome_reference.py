"""Small, offline-readable GRCh38 teaching selection. No personal data."""

import gzip
import json
import re
import time
from pathlib import Path
from urllib.request import urlopen

OUT = Path(__file__).resolve().parents[1] / "data/private"
BASE = "https://rest.ensembl.org/"
BANDS = "https://hgdownload.soe.ucsc.edu/goldenPath/hg38/database/cytoBandIdeo.txt.gz"
SYMBOLS = [
    "LMNA",
    "FHL2",
    "COL7A1",
    "EGF",
    "TERT",
    "ELOVL2",
    "ELN",
    "WRN",
    "CDKN2A",
    "PTEN",
    "INS",
    "COL2A1",
    "BRCA2",
    "DICER1",
    "FBN1",
    "MC1R",
    "COL1A1",
    "SMAD4",
    "APOE",
    "GNAS",
    "SOD1",
    "CHEK2",
    "DMD",
    "SRY",
    "MT-CO1",
    "TP53",
    "COL1A2",
    "KLF14",
    "TET1",
    "TET2",
    "TET3",
]


def get(path):
    for attempt in range(3):
        try:
            with urlopen(
                BASE + path + "?content-type=application/json", timeout=12
            ) as response:
                return json.loads(response.read(500000))
        except OSError:
            if attempt == 2:
                raise
            time.sleep(2)
    raise RuntimeError("Unavailable")


def build(reuse=False):
    OUT.mkdir(parents=True, exist_ok=True)
    release = get("info/data")["releases"][0]
    with urlopen(BANDS, timeout=15) as response:
        raw = gzip.decompress(response.read(100000)).decode()
    bands = {}
    for line in raw.splitlines():
        chrom, start, end, band, stain = line.split("\t")
        if re.fullmatch(r"chr([1-9]|1[0-9]|2[0-2]|X|Y)", chrom):
            bands.setdefault(chrom[3:], []).append([int(start), int(end), band, stain])
    assert len(bands) == 24
    existing = OUT / "genome.json"
    cached = {}
    if reuse and existing.exists():
        old = json.loads(existing.read_text(encoding="utf8"))
        if old["release"] == release:
            cached = {g["symbol"]: g for g in old["genes"]}
    genes = []
    for symbol in SYMBOLS:
        if symbol in cached:
            genes.append(cached[symbol])
            continue
        item = get("lookup/symbol/homo_sapiens/" + symbol)
        assert item["display_name"] == symbol and item["assembly_name"] == "GRCh38"
        chrom = item["seq_region_name"]
        start = item["start"]
        window = get(f"sequence/region/human/{chrom}:{start}..{start + 59}:1")[
            "seq"
        ].upper()
        assert len(window) == 60 and re.fullmatch("[ACGTN]+", window)
        genes.append(
            {
                "symbol": symbol,
                "chrom": chrom,
                "sequence": window,
                "title": item["description"].split(" [Source:")[0],
                **{k: item[k] for k in ("start", "end", "strand", "id", "version")},
            }
        )
        print(symbol, chrom, flush=True)
    assert {g["chrom"] for g in genes} == set(bands) | {"MT"}
    assert get("info/data")["releases"][0] == release
    file = OUT / "genome.json"
    temp = file.with_suffix(".tmp")
    temp.write_text(
        json.dumps({"genes": genes, "bands": bands, "release": release}),
        encoding="utf8",
    )
    temp.replace(file)


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser()
    parser.add_argument("--reuse-release", action="store_true")
    build(parser.parse_args().reuse_release)
