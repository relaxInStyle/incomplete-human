from alembic import op

revision = "0001"
down_revision = None


def upgrade():
    op.execute("""
    CREATE SCHEMA catalog;
    CREATE SCHEMA bio;
    CREATE SCHEMA evidence;
    CREATE SCHEMA ops;
    CREATE TABLE catalog.source(
      id text PRIMARY KEY, label text NOT NULL, rights text NOT NULL);
    CREATE TABLE catalog.release(
      id text PRIMARY KEY, source text NOT NULL REFERENCES catalog.source,
      checksum text NOT NULL CHECK(length(checksum)=64), captured timestamptz DEFAULT now(),
      visibility text NOT NULL CHECK(visibility IN ('public','restricted')));
    CREATE TABLE bio.entity(
      id uuid PRIMARY KEY, accession text UNIQUE NOT NULL, label text NOT NULL,
      kind text NOT NULL, scene text UNIQUE NOT NULL, description text NOT NULL,
      release text NOT NULL REFERENCES catalog.release);
    CREATE TABLE evidence.assertion(
      id uuid PRIMARY KEY, entity uuid NOT NULL REFERENCES bio.entity, predicate text NOT NULL);
    CREATE INDEX by_entity ON evidence.assertion(entity);
    CREATE TABLE evidence.record(
      id uuid PRIMARY KEY, release text NOT NULL REFERENCES catalog.release, locator text NOT NULL,
      context text NOT NULL, limitation text NOT NULL, UNIQUE(release,locator));
    CREATE TABLE evidence.version(
      assertion uuid REFERENCES evidence.assertion, revision integer CHECK(revision>0),
      record uuid NOT NULL REFERENCES evidence.record, statement text NOT NULL,
      status text NOT NULL CHECK(status IN ('synthetic','reference','hypothesis')),
      review text NOT NULL DEFAULT 'unreviewed', created timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY(assertion,revision));
    CREATE TABLE evidence.dependency(
      child uuid, child_revision integer, parent uuid, parent_revision integer,
      PRIMARY KEY(child,child_revision,parent,parent_revision),
      FOREIGN KEY(child,child_revision) REFERENCES evidence.version,
      FOREIGN KEY(parent,parent_revision) REFERENCES evidence.version);
    CREATE TABLE evidence.question(
      id text PRIMARY KEY, entity uuid NOT NULL REFERENCES bio.entity,
      question text NOT NULL, scope text NOT NULL, resolution text NOT NULL);
    CREATE TABLE ops.ingest_run(
      release text PRIMARY KEY REFERENCES catalog.release, adapter text NOT NULL,
      records integer NOT NULL CHECK(records>=0), imported timestamptz DEFAULT now());
    CREATE TABLE ops.rejected(
      checksum text PRIMARY KEY, reason text NOT NULL, rejected timestamptz DEFAULT now());
    CREATE VIEW evidence.visible AS
    WITH RECURSIVE flagged(id,rev) AS (
       SELECT v.assertion,v.revision FROM evidence.version v
       JOIN evidence.version n ON n.assertion=v.assertion AND n.revision>v.revision
       UNION
       SELECT d.child,d.child_revision FROM evidence.dependency d
       JOIN flagged f ON (d.parent,d.parent_revision)=(f.id,f.rev)
    )
    SELECT v.*, a.entity, r.locator,r.context,r.limitation,r.release,
      s.label AS source,l.checksum, f.id IS NOT NULL AS flagged
    FROM evidence.version v JOIN evidence.assertion a ON a.id=v.assertion
    JOIN bio.entity e ON e.id=a.entity JOIN catalog.release er ON er.id=e.release
    JOIN evidence.record r ON r.id=v.record JOIN catalog.release l ON l.id=r.release
    JOIN catalog.source s ON s.id=l.source
    LEFT JOIN flagged f ON (f.id,f.rev)=(v.assertion,v.revision)
    WHERE l.visibility='public' AND er.visibility='public';
    """)


def downgrade():
    raise RuntimeError(
        "Restore a verified snapshot instead of deleting evidence history"
    )
