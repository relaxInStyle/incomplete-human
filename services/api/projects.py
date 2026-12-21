"""Local accounts. Session secrets stay out of the project data."""

import hashlib
import hmac
import json
import re
import secrets
from datetime import UTC, datetime
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from starlette.concurrency import run_in_threadpool

from .db import engine


def local(request: Request, response: Response):
    response.headers["Cache-Control"] = "no-store"
    if (
        request.headers.get("origin")
        not in {"http://127.0.0.1:8711", "http://localhost:8711"}
        or request.headers.get("x-ihp-request") != "workspace"
    ):
        raise HTTPException(403, "Use the local workspace.")


router = APIRouter(prefix="/workspace", dependencies=[Depends(local)])


class Credentials(BaseModel):
    handle: str = Field(pattern=r"^[a-zA-Z0-9_-]{3,40}$")
    password: str = Field(min_length=12, max_length=256)


class Assessment(BaseModel):
    prerequisite: str = Field(default="", max_length=500)
    model_config = ConfigDict(extra="forbid")
    source: str
    group: str
    reason: str
    claim: str
    direction: str = Field(pattern="^(Unassessed|Supports|Challenges|Inconclusive)$")


class Draft(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str = Field(min_length=1, max_length=512)
    answers: list[str] = Field(min_length=7, max_length=7)
    refs: list[str] = Field(max_length=1000)
    assessments: list[Assessment] = Field(default_factory=list, max_length=1000)
    action: str = Field(max_length=600)
    at: str


class Edit(BaseModel):
    id: UUID
    expected: int = Field(ge=0)
    remove: bool = False
    draft: Draft | None = None


def derive(password, salt):
    return hashlib.scrypt(
        password.encode(),
        salt=bytes.fromhex(salt),
        n=2**15,
        r=8,
        p=3,
        maxmem=64 * 1024**2,
    ).hex()


def fingerprint(token):
    return hashlib.sha256(token.encode()).hexdigest()


def log(db, owner, action, project=None, revision=None):
    db.execute(
        text(
            "INSERT INTO workspace.event(owner,action,project,revision) VALUES(:owner,:action,:project,:revision)"
        ),
        {"owner": owner, "action": action, "project": project, "revision": revision},
    )


@router.post("/auth/{mode}")
async def auth(mode: str, request: Request):
    try:
        c = Credentials.model_validate_json(await request.body())
    except ValueError:
        raise HTTPException(
            400, "Use a 3–40 character handle and a 12–256 character password."
        ) from None
    return await run_in_threadpool(authenticate, mode, c)


def authenticate(mode: str, c: Credentials):
    handle = c.handle.lower()
    with engine.begin() as db:
        if mode == "register":
            salt = secrets.token_hex(16)
            owner = uuid4()
            try:
                db.execute(
                    text(
                        "INSERT INTO workspace.researcher(id,handle,password_hash) VALUES(:id,:h,:p)"
                    ),
                    {
                        "id": owner,
                        "h": handle,
                        "p": salt + "." + derive(c.password, salt),
                    },
                )
            except IntegrityError:
                raise HTTPException(409, "Choose another handle.") from None
        elif mode == "login":
            row = db.execute(
                text(
                    "SELECT id,password_hash FROM workspace.researcher WHERE handle=:h"
                ),
                {"h": handle},
            ).first()
            salt, expected = row.password_hash.split(".") if row else ("00" * 16, "")
            if not hmac.compare_digest(derive(c.password, salt), expected) or not row:
                raise HTTPException(401, "Invalid sign-in.")
            owner = row.id
        else:
            raise HTTPException(404)
        token = secrets.token_urlsafe(32)
        db.execute(text("DELETE FROM workspace.session WHERE expires<=now()"))
        db.execute(
            text("INSERT INTO workspace.session(digest,owner) VALUES(:digest,:owner)"),
            {"digest": fingerprint(token), "owner": owner},
        )
        log(db, owner, mode)
        return {"token": token, "handle": handle}


def identity(db, request):
    digest = fingerprint(request.headers.get("x-ihp-session", ""))
    owner = db.scalar(
        text(
            "SELECT owner FROM workspace.session WHERE digest=:digest AND expires>now()"
        ),
        {"digest": digest},
    )
    if not owner:
        raise HTTPException(401, "Sign in again.")
    return owner, digest


@router.post("/logout")
def logout(request: Request):
    with engine.begin() as db:
        owner, digest = identity(db, request)
        db.execute(text("DELETE FROM workspace.session WHERE digest=:d"), {"d": digest})
        log(db, owner, "logout")
    return {"ok": True}


@router.post("/projects")
def projects(request: Request, edit: Edit | None = None):
    with engine.begin() as db:
        owner, _ = identity(db, request)
        if edit:
            args = {"owner": owner, "id": edit.id, "n": edit.expected}
            if edit.remove:
                change = db.execute(
                    text(
                        "DELETE FROM workspace.project WHERE owner=:owner AND id=:id AND revision=:n RETURNING id"
                    ),
                    args,
                )
            elif not edit.expected:
                change = db.execute(
                    text(
                        "INSERT INTO workspace.project(owner,id,revision) VALUES(:owner,:id,1) ON CONFLICT DO NOTHING RETURNING id"
                    ),
                    args,
                )
            else:
                change = db.execute(
                    text(
                        "UPDATE workspace.project SET revision=revision+1,updated=now() WHERE owner=:owner AND id=:id AND revision=:n RETURNING id"
                    ),
                    args,
                )
            if not change.first():
                raise HTTPException(409, "Project changed. Export before reloading.")
            if not edit.remove:
                d = edit.draft
                if (
                    not d
                    or not d.title.strip()
                    or len(d.model_dump_json()) > 1000000
                    or any(
                        not re.fullmatch(
                            r"(?:[1-9][0-9]{0,8}|10\.[0-9]{4,9}/[-a-zA-Z0-9._;()/:]+)",
                            s,
                        )
                        for s in d.refs
                    )
                    or len(set(d.refs)) != len(d.refs)
                    or len({a.source for a in d.assessments}) != len(d.assessments)
                    or any(a.source not in d.refs for a in d.assessments)
                ):
                    raise HTTPException(400, "Invalid project draft.")
                d.at = datetime.now(UTC).isoformat()
                db.execute(
                    text(
                        "INSERT INTO workspace.version(owner,project,revision,draft) VALUES(:owner,:id,:n+1,CAST(:draft AS jsonb))"
                    ),
                    {**args, "draft": json.dumps(d.model_dump())},
                )
            log(
                db,
                owner,
                "delete" if edit.remove else "save",
                edit.id,
                edit.expected + int(not edit.remove),
            )
        return [
            dict(r)
            for r in db.execute(
                text("""SELECT p.id,jsonb_agg(v.draft ORDER BY v.revision) AS versions
          FROM workspace.project p JOIN workspace.version v ON (v.owner,v.project)=(p.owner,p.id)
          WHERE p.owner=:owner GROUP BY p.id,p.updated ORDER BY p.updated DESC"""),
                {"owner": owner},
            ).mappings()
        ]
