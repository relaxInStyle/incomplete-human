"""Immutable study digests and local review history."""

from alembic import op

revision = "0005"
down_revision = "0004"


def upgrade():
    op.execute("""
    CREATE SCHEMA literature;
    CREATE TABLE literature.study (
        pmid text PRIMARY KEY CHECK(pmid ~ '^[0-9]+$'),
        doi text UNIQUE NOT NULL,
        batch integer NOT NULL CHECK(batch>0));
    CREATE TABLE literature.digest (
        pmid text REFERENCES literature.study,revision integer NOT NULL CHECK(revision>0),
        fingerprint text NOT NULL,created timestamptz NOT NULL DEFAULT now(),
        csl jsonb NOT NULL, finding jsonb NOT NULL, provenance jsonb NOT NULL,
        PRIMARY KEY(pmid,revision), UNIQUE(pmid,fingerprint));
    CREATE TABLE literature.passage (
        pmid text,revision integer,locator text NOT NULL,excerpt text,
        rights text NOT NULL, PRIMARY KEY(pmid,revision,locator),
        FOREIGN KEY(pmid,revision) REFERENCES literature.digest,
        CHECK(excerpt IS NULL OR rights='cc by'));
    CREATE VIEW literature.current AS
        SELECT DISTINCT ON(s.pmid) s.pmid,s.doi,s.batch,d.revision,d.created,d.csl,
        d.finding,d.provenance,p.locator,p.rights,p.excerpt
        FROM literature.study s JOIN literature.digest d USING(pmid)
        JOIN literature.passage p USING(pmid,revision)
        ORDER BY s.pmid,d.revision DESC;
    """)


def downgrade():
    raise RuntimeError("Preserve literature revisions and restore from backup")
