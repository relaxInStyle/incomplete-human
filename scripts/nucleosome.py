"""Extract an educational C-alpha and C1-prime trace from PDB 3AFA."""

import hashlib
import itertools
import json
from pathlib import Path
from urllib.request import urlopen

URL = "https://files.rcsb.org/download/3AFA.pdb"
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "apps/web/public/.local/3afa.json"


def trace(raw: bytes):
    rows = raw.decode("ascii").splitlines()
    chains = {}
    for chain in "ABCDEFGHIJ":
        atom = "C1'" if chain in "IJ" else "CA"
        points = [
            [int(r[22:26]), *[float(r[j : j + 8]) for j in (30, 38, 46)]]
            for r in rows
            if r.startswith("ATOM  ")
            and r[21] == chain
            and r[12:16].strip() == atom
            and r[16] in " A"
        ]
        if not points or any(a[0] + 1 != b[0] for a, b in itertools.pairwise(points)):
            raise ValueError("Missing segment or duplicate atom in " + chain)
        if chain in "IJ" and len(points) != 146:
            raise ValueError("Check DNA chain length")
        chains[chain] = points
    for chain in "AE":
        for site in (4, 9, 27):
            if not any(
                line.startswith(f"REMARK 465     LYS {chain}{site:6d} ")
                for line in rows
            ):
                raise ValueError("Review H3 unresolved residue annotation")
    return {"pdb": "3AFA", "sha256": hashlib.sha256(raw).hexdigest(), "chains": chains}


if __name__ == "__main__":
    cache = ROOT / "data/private/3afa.pdb"
    if cache.exists():
        data = cache.read_bytes()
    else:
        with urlopen(URL, timeout=25) as response:
            data = response.read(2000000)
    result = trace(data)
    OUT.parent.mkdir(exist_ok=True, parents=True)
    OUT.write_text(json.dumps(result, separators=(",", ":")), encoding="utf8")
    print({k: len(v) for k, v in result["chains"].items()})
