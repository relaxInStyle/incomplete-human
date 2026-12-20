"""Extract hg19 peak calls near selected RefSeq transcription starts."""

import gzip
import hashlib
import json
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "data/private"
BASE = "https://hgdownload.soe.ucsc.edu/goldenPath/hg19/"
OUT = ROOT / "apps/web/public/.local/accessibility.json"
TRACKS = {
    f"{label} · R{rep}": f"encodeDCC/wgEncodeUwDnase/wgEncodeUwDnase{cell}PkRep{rep}.narrowPeak.gz"
    for cell, label in [("Nhdfad", "NHDF-Ad"), ("Hff", "HFF")]
    for rep in (1, 2)
}

for mark, code in zip(
    ("H3K4me1", "H3K4me3", "H3K9ac", "H3K9me3", "H3K27ac", "H3K27me3"),
    ("04me1", "4me3Std", "9acStd", "09me3", "27acStd", "27me3Std"),
    strict=True,
):
    TRACKS[mark] = (
        f"encodeDCC/wgEncodeBroadHistone/wgEncodeBroadHistoneNhdfadH3k{code}Pk.broadPeak.gz"
    )


def source(path):
    file = CACHE / Path(path).name
    if not file.exists():
        with urlopen(BASE + path, timeout=90) as response:
            data = response.read()
        gzip.decompress(data)
        file.write_bytes(data)
    digest = hashlib.sha256(file.read_bytes()).hexdigest()
    expected = json.loads((ROOT / "scripts/accessibility_sources.json").read_text())
    if expected[BASE + path] != digest:
        raise ValueError(f"Source changed, review before updating manifest: {path}")
    return file, {
        "url": BASE + path,
        "sha256": digest,
    }


def build():
    wanted = {}
    genes = json.loads((CACHE / "genome.json").read_text())["genes"]
    for gene in genes:
        wanted.setdefault("chr" + str(gene["chrom"]), []).append(gene["symbol"])
    ref, meta = source("database/refGene.txt.gz")
    loci = {}
    with gzip.open(ref, "rt") as rows:
        for row in rows:
            f = row.split("\t")
            symbol = f[12]
            if symbol not in wanted.get(f[2], []) or not f[1].startswith("NM_"):
                continue
            start = int(f[4]) if f[3] == "+" else int(f[5]) - 1
            loci.setdefault(symbol, {})[f[1]] = {
                "chr": f[2],
                "strand": f[3],
                "start": start,
            }
    anchors = {}
    for symbol, records in sorted(loci.items()):
        tx = min(records)
        anchors[symbol] = {**records[tx], "tx": tx, "tracks": []}
    tracks = []
    for label, path in TRACKS.items():
        file, info = source(path)
        tracks.append({"label": label, **info})
        by_chr = {}
        for locus in anchors.values():
            locus["tracks"].append([])
            by_chr.setdefault(locus["chr"], []).append(locus)
        with gzip.open(file, "rt") as rows:
            for row in rows:
                chrom, a, b, *_ = row.split("\t")
                left, right = int(a), int(b)
                if not 0 <= left < right:
                    raise ValueError("Invalid BED coordinates")
                for locus in by_chr.get(chrom, []):
                    if left < locus["start"] + 10001 and right > locus["start"] - 10000:
                        locus["tracks"][-1].append([left, right])
    if not anchors or any(
        not any(g["tracks"][i] for g in anchors.values()) for i in range(len(tracks))
    ):
        raise ValueError("Missing data")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(
        json.dumps(
            {"reference": meta, "tracks": tracks, "genes": anchors},
            separators=(",", ":"),
        ),
        encoding="utf8",
    )
    print(
        len(anchors),
        "loci",
        [
            sum(len(g["tracks"][i]) for g in anchors.values())
            for i in range(len(tracks))
        ],
    )


if __name__ == "__main__":
    build()
