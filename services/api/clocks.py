"""Private reference metadata only. Never treat these as validated predictors."""

import hashlib
import json
import sys
from datetime import datetime
from pathlib import Path

from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import text

from .db import engine


class Clock(BaseModel):
    model_config = ConfigDict(extra="forbid", str_min_length=1)
    name: str
    description: str
    modality: str
    model_modality: str
    year: int = Field(ge=1900, le=2100)
    reported: int = Field(ge=0)
    indexed: int = Field(ge=0)
    intercepts: int = Field(ge=0)
    row_count: int = Field(ge=0)
    citation: str
    doi: str


class Catalog(BaseModel):
    snapshot: str
    loaded: datetime
    files: dict[str, str]
    entries: list[Clock]


def ingest(payload, expected=233):
    entries = [Clock.model_validate(x) for x in payload["entries"]]
    if len(entries) != expected or len({x.name for x in entries}) != expected:
        raise ValueError("Unexpected number of unique clocks")
    files = payload["files"]
    if set(files) != {
        "clock_descriptions.parquet",
        "unified_aging_clocks.parquet",
    } or not all(len(bytes.fromhex(v)) == 32 for v in files.values()):
        raise ValueError("Missing input checksums")
    digest = hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()
    with engine.begin() as db:
        db.execute(text("SELECT pg_advisory_xact_lock(1450522)"))
        old = db.scalar(text("SELECT digest FROM clocks.snapshot WHERE active"))
        if old == digest:
            count = db.scalar(text("SELECT count(*) FROM clocks.local_catalog"))
            if count != expected:
                raise ValueError("Stored snapshot incomplete")
            return "unchanged", count, digest
        db.execute(text("UPDATE clocks.snapshot SET active=false WHERE active"))
        db.execute(
            text("""INSERT INTO clocks.snapshot(digest,files,n)
            VALUES(:d,CAST(:f AS jsonb),:n) ON CONFLICT(digest) DO UPDATE SET active=true"""),
            {"d": digest, "f": json.dumps(files), "n": expected},
        )
        db.execute(
            text("""INSERT INTO clocks.entry(snapshot,name,description,modality,year,citation,doi,
        reported,indexed,intercepts,row_count,model_modality) VALUES
        (:d,:name,:description,:modality,:year,:citation,:doi,:reported,:indexed,:intercepts,:row_count,:model_modality)
        ON CONFLICT DO NOTHING"""),
            [{"d": digest, **x.model_dump()} for x in entries],
        )
        if db.scalar(text("SELECT count(*) FROM clocks.local_catalog")) != expected:
            raise ValueError("Incomplete import")
    return "imported", expected, digest


if __name__ == "__main__":
    print(ingest(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8-sig"))))
