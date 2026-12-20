"""Read-only, bounded OLS label audit. Never downloads an ontology release."""

import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

REGISTRY = json.loads(
    (Path(__file__).resolve().parents[2] / "data/registry/ontology.json").read_text(
        encoding="utf8"
    )
)
BASE = "https://www.ebi.ac.uk/ols4/api/ontologies/"


def reference(accession):
    if accession not in REGISTRY["terms"]:
        return None
    return {
        "label": REGISTRY["terms"][accession],
        "provider": REGISTRY["provider"],
        "checked": REGISTRY["checked"],
        "scope": REGISTRY["scope"],
        "version": REGISTRY["versions"][accession.split(":")[0]],
    }


def request(path):
    with urlopen(BASE + path, timeout=12) as response:
        return json.loads(response.read(1000000))


def audit(get=request):
    differences = []
    for namespace, version in REGISTRY["versions"].items():
        if get(namespace.lower())["config"]["versionIri"] != version:
            differences.append(namespace + " version changed")
    for accession, label in REGISTRY["terms"].items():
        query = (
            accession.split(":")[0].lower()
            + "/terms?"
            + urlencode({"obo_id": accession})
        )
        terms = get(query)["_embedded"]["terms"]
        if not any(
            row["obo_id"] == accession
            and row["label"] == label
            and not row.get("is_obsolete")
            for row in terms
        ):
            differences.append(accession + " needs review")
    return differences


if __name__ == "__main__":
    changes = audit()
    if changes:
        raise SystemExit("\n".join(changes))
    print(
        "Five labels and three release identifiers match the registry. No records written."
    )
