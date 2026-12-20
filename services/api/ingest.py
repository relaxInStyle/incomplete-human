"""Bounded local fixture adapter. No publication of arbitrary upstream files."""

import argparse
import hashlib
from pathlib import Path
from typing import Literal
from uuid import NAMESPACE_URL, uuid5

from pydantic import BaseModel, ConfigDict, Field, ValidationError
from sqlalchemy import text

from .db import engine

FILE = Path(__file__).resolve().parents[2] / "data/fixtures/cell.json"


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", str_min_length=1)


class Entity(Strict):
    accession: str = Field(pattern=r"^(GO|CL|UBERON):[0-9]{7}$")
    label: str
    kind: str
    scene: Literal["cell", "mito", "cyto", "dermis", "nucleus"]
    description: str


class Question(Strict):
    id: str
    question: str
    scope: str
    resolution: str


class Batch(Strict):
    release: Literal["cell-demo-1"]
    entities: list[Entity] = Field(min_length=5, max_length=5)
    question: Question


def uid(key):
    return uuid5(
        NAMESPACE_URL, "https://github.com/relaxInStyle/incomplete-human/" + key
    )


def load(raw: bytes, dry=False):
    digest = hashlib.sha256(raw).hexdigest()
    try:
        data = Batch.model_validate_json(raw)
    except ValidationError as exc:
        if not dry:
            with engine.begin() as db:
                db.execute(
                    text(
                        "INSERT INTO ops.rejected(checksum,reason) VALUES(:hash,:reason) ON CONFLICT DO NOTHING"
                    ),
                    {"hash": digest, "reason": str(exc.errors()[0]["loc"])},
                )
        raise
    if dry:
        return {
            "release": data.release,
            "checksum": digest,
            "entities": len(data.entities),
        }
    with engine.begin() as db:

        def run(sql, **kw):
            return db.execute(text(sql), kw)

        run("SELECT pg_advisory_xact_lock(1450521)")
        previous = run(
            "SELECT checksum FROM catalog.release WHERE id=:rel", rel=data.release
        ).scalar()
        if previous:
            if digest != previous:
                raise ValueError(
                    "Release changed. Preserve original and assign a new release."
                )
            return {"result": "unchanged", "checksum": digest}
        run(
            "INSERT INTO catalog.source VALUES ('demo','IHP illustration fixture','Original test material. Reuse pending.')"
        )
        run(
            "INSERT INTO catalog.release(id,source,checksum,visibility) VALUES(:rel,'demo',:hash,'public')",
            rel=data.release,
            hash=digest,
        )
        for i, item in enumerate(data.entities):
            eid = uid(item.accession)
            run(
                """INSERT INTO bio.entity(id,accession,label,kind,scene,description,release)
            VALUES(:id,:accession,:label,:kind,:scene,:description,:rel)""",
                id=eid,
                rel=data.release,
                **item.model_dump(),
            )
            aid = uid("claim/" + item.accession)
            run(
                "INSERT INTO evidence.assertion VALUES(:id,:entity,'illustrates')",
                id=aid,
                entity=eid,
            )
            for rev in (1, 2) if item.scene == "cell" else (1,):
                rid = uid(f"record/{item.accession}/{rev}")
                statement = item.description
                if item.scene == "cell" and rev == 1:
                    statement = "The highlighted region is a cell. Superseded because the cell type was omitted."
                run(
                    """INSERT INTO evidence.record VALUES(:id,:rel,:locator,'Synthetic human dermal cell illustration',
                'No donor, assay, measured geometry or biological outcome. Counts and positions are illustrative.')""",
                    id=rid,
                    rel=data.release,
                    locator=f"entities/{i} • illustration revision {rev}",
                )
                run(
                    """INSERT INTO evidence.version(assertion,revision,record,statement,status)
                VALUES(:id,:rev,:rid,:statement,'synthetic')""",
                    id=aid,
                    rev=rev,
                    rid=rid,
                    statement=statement,
                )
        run(
            "INSERT INTO evidence.question VALUES(:id,:entity,:question,:scope,:resolution)",
            entity=uid("CL:0000057"),
            **data.question.model_dump(),
        )
        run(
            "INSERT INTO ops.ingest_run(release,adapter,records) VALUES(:rel,'cell/1',:n)",
            rel=data.release,
            n=len(data.entities),
        )
    return {"result": "imported", "checksum": digest}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true")
    print(load(FILE.read_bytes(), parser.parse_args().dry_run))
