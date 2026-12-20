"""Keep private rows outside the runtime account's grants."""

from alembic import op

revision = "0002"
down_revision = "0001"


def upgrade():
    op.execute("""
    CREATE VIEW catalog.public_sources WITH (security_barrier=true) AS
    SELECT s.id,s.label,s.rights,r.id AS release,r.checksum
    FROM catalog.source s JOIN catalog.release r ON r.source=s.id WHERE r.visibility='public';

    CREATE VIEW bio.public_entities WITH (security_barrier=true) AS
    SELECT e.id,e.accession,e.label,e.kind,e.scene,e.description
    FROM bio.entity e JOIN catalog.release r ON r.id=e.release WHERE r.visibility='public';

    CREATE VIEW evidence.public_questions WITH (security_barrier=true) AS
    SELECT q.* FROM evidence.question q JOIN bio.public_entities e ON e.id=q.entity;
    ALTER VIEW evidence.visible SET (security_barrier=true);
    """)


def downgrade():
    op.execute("""
    ALTER VIEW evidence.visible RESET (security_barrier);
    DROP VIEW evidence.public_questions;
    DROP VIEW bio.public_entities;
    DROP VIEW catalog.public_sources;
    """)
