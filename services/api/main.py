import json
import os
from datetime import datetime
from pathlib import Path
from uuid import UUID

from fastapi import APIRouter, FastAPI, HTTPException, Query
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from starlette.middleware.trustedhost import TrustedHostMiddleware

from .assistant import router as assistant_router
from .clocks import Catalog
from .db import engine
from .ingest import Entity, Question
from .projects import router as project_router
from .reference import reference

app = FastAPI(title="Incomplete Human · local catalog", version="0.1.0")
app.add_middleware(
    TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "testserver"]
)
api = APIRouter(prefix="/api/v1")
api.include_router(assistant_router)
api.include_router(project_router)


class Entry(Entity):
    id: UUID


class Page(BaseModel):
    items: list[Entry]
    next_cursor: str | None


class Evidence(BaseModel):
    assertion: UUID
    revision: int
    record: UUID
    statement: str
    status: str
    review: str
    created: datetime
    entity: UUID
    locator: str
    context: str
    limitation: str
    release: str
    source: str
    checksum: str
    flagged: bool


class Reference(BaseModel):
    label: str
    provider: str
    checked: str
    version: str
    scope: str


class Detail(Entry):
    reference: Reference | None
    history: list[Evidence]
    questions: list[Question]


class Source(BaseModel):
    id: str
    label: str
    rights: str
    release: str
    checksum: str


def rows(sql, **params):
    try:
        with engine.begin() as db:
            if not db.in_nested_transaction():
                db.execute(text("SET TRANSACTION READ ONLY"))
            return [dict(r) for r in db.execute(text(sql), params).mappings()]
    except SQLAlchemyError:
        raise HTTPException(503, "Catalog unavailable") from None


def one(sql, **params):
    result = rows(sql, **params)
    if not result:
        raise HTTPException(404, "Record unavailable")
    return result[0]


@api.get("/health")
def health():
    version = one("SELECT version_num FROM alembic_version")["version_num"]
    if version != "0005":
        raise HTTPException(503, "Migration required")
    return {"ready": True, "schema": version}


@api.get("/sources", response_model=list[Source])
def sources():
    return rows("SELECT * FROM catalog.public_sources ORDER BY release LIMIT 100")


ENTITIES = "SELECT e.* FROM bio.public_entities e WHERE TRUE "


@api.get("/entities", response_model=Page)
def entities(
    q: str = Query("", max_length=100),
    cursor: str = Query("", max_length=60),
    limit: int = Query(20, ge=1, le=100),
):
    items = rows(
        ENTITIES
        + """AND e.accession>:cursor AND (strpos(lower(e.label),lower(:q))>0
    OR e.accession=upper(:q) OR e.id::text=:q) ORDER BY e.accession LIMIT :n""",
        q=q.strip(),
        cursor=cursor,
        n=limit + 1,
    )
    return {
        "items": items[:limit],
        "next_cursor": items[limit - 1]["accession"] if len(items) > limit else None,
    }


QUESTIONS = "SELECT q.id,q.question,q.scope,q.resolution FROM evidence.public_questions q WHERE TRUE "


@api.get("/questions", response_model=list[Question])
def questions():
    return rows(QUESTIONS + "ORDER BY q.id LIMIT 100")


@api.get("/entities/{eid}", response_model=Detail)
def detail(eid: UUID):
    entry = one(ENTITIES + "AND e.id=:id", id=eid)
    return {
        **entry,
        "reference": reference(entry["accession"]),
        "history": rows(
            "SELECT * FROM evidence.visible WHERE entity=:id ORDER BY revision DESC",
            id=eid,
        ),
        "questions": rows(QUESTIONS + "AND q.entity=:id ORDER BY q.id", id=eid),
    }


@api.get("/assertions/{aid}", response_model=Evidence)
def assertion(aid: UUID, version: int | None = Query(None, ge=1)):
    return one(
        """SELECT * FROM evidence.visible WHERE assertion=:id AND revision=coalesce(:v,revision)
    ORDER BY revision DESC LIMIT 1""",
        id=aid,
        v=version,
    )


@api.get("/evidence/{rid}", response_model=Evidence)
def evidence(rid: UUID):
    return one("SELECT * FROM evidence.visible WHERE record=:id", id=rid)


@api.get("/clocks", response_model=Catalog)
def clocks():
    if os.getenv("IHP_LOCAL_CLOCKS") != "1":
        raise HTTPException(404, "Local catalog disabled")
    data = rows("SELECT * FROM clocks.local_catalog ORDER BY lower(name),name")
    if not data:
        raise HTTPException(404, "No clock snapshot loaded")
    first = data[0]
    return {
        "files": first["files"],
        "loaded": first["loaded"],
        "snapshot": first["snapshot"],
        "entries": [
            {k: r[k] for k in r if k not in ("files", "loaded", "snapshot")}
            for r in data
        ],
    }


LOCAL = Path(__file__).resolve().parents[2] / "data/private"


@api.get("/studies")
def studies():
    if os.getenv("IHP_LOCAL_CLOCKS") != "1":
        raise HTTPException(404, "Local research collection disabled")
    return rows(
        "SELECT * FROM literature.current ORDER BY batch,(finding->>'method'='chemical') DESC,pmid"
    )


@api.get("/publications")
def publications():
    if os.getenv("IHP_LOCAL_CLOCKS") != "1":
        raise HTTPException(404, "Local catalog disabled")
    return rows("""WITH normalized AS (
        SELECT replace(lower(doi),'%2f','/') AS doi,citation,name FROM clocks.local_catalog
        ) SELECT substr(doi,17) AS doi,min(citation) AS citation,
        array_agg(name ORDER BY name) AS clocks FROM normalized
        WHERE doi ~* '^https://doi[.]org/10[.][0-9]{4,9}/[-a-zA-Z0-9._;()/:]+$'
        GROUP BY substr(doi,17) ORDER BY min(citation)""")


@api.get("/genome")
def genome():
    file = LOCAL / "genome.json"
    if not file.is_file():
        raise HTTPException(404, "Reference selection not installed")
    return json.loads(file.read_text(encoding="utf8"))


@api.get("/clock-links")
def clock_links():
    file = LOCAL / "gene_links.json"
    if os.getenv("IHP_LOCAL_CLOCKS") != "1" or not file.is_file():
        raise HTTPException(404, "Local links unavailable")
    data = json.loads(file.read_text(encoding="utf8"))
    source = one("SELECT files FROM clocks.local_catalog LIMIT 1")["files"]
    if source.get("unified_aging_clocks.parquet") != data["sha256"]:
        raise HTTPException(409, "Refresh links against the active clock release")
    return data["links"]


app.include_router(api)
dist = Path(__file__).resolve().parents[2] / "apps/web/dist"
if dist.is_dir():
    app.mount("/", StaticFiles(directory=dist, html=True))
