"""Account-scoped research drafts, immutable revisions and sessions."""

from alembic import op

revision = "0004"
down_revision = "0003"


def upgrade():
    op.execute("""
    CREATE SCHEMA workspace;
    CREATE TABLE workspace.researcher (
        id uuid PRIMARY KEY, handle text UNIQUE NOT NULL, password_hash text NOT NULL,
        created timestamptz NOT NULL DEFAULT now());
    CREATE TABLE workspace.session (
        digest text PRIMARY KEY, owner uuid NOT NULL REFERENCES workspace.researcher,
        expires timestamptz NOT NULL DEFAULT now()+interval '12 hours');
    CREATE TABLE workspace.project (
        owner uuid NOT NULL REFERENCES workspace.researcher, id uuid NOT NULL,
        revision int NOT NULL CHECK(revision>0), updated timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY(owner,id));
    CREATE TABLE workspace.version (
        owner uuid NOT NULL, project uuid NOT NULL, revision int NOT NULL, draft jsonb NOT NULL,
        created timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(owner,project,revision),
        FOREIGN KEY(owner,project) REFERENCES workspace.project ON DELETE CASCADE);
    CREATE TABLE workspace.event (
        owner uuid NOT NULL REFERENCES workspace.researcher, action text NOT NULL,
        project uuid, revision int, created timestamptz NOT NULL DEFAULT clock_timestamp());
    """)


def downgrade():
    raise RuntimeError("Preserve researcher projects and restore from backup")
