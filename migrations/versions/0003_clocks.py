"""Isolated local clock descriptions. No coefficients or participant data."""

from alembic import op

revision = "0003"
down_revision = "0002"


def upgrade():
    op.execute("""
    CREATE SCHEMA clocks;
    CREATE TABLE clocks.snapshot(
      digest text PRIMARY KEY, files jsonb NOT NULL, loaded timestamptz NOT NULL DEFAULT now(),
      n integer NOT NULL CHECK(n>0), active boolean NOT NULL DEFAULT true);
    CREATE UNIQUE INDEX only_one_active ON clocks.snapshot(active) WHERE active;
    CREATE TABLE clocks.entry(
      snapshot text REFERENCES clocks.snapshot, name text NOT NULL,
      description text NOT NULL, modality text NOT NULL, year integer NOT NULL,
      citation text NOT NULL, doi text NOT NULL, reported integer NOT NULL CHECK(reported>=0),
      indexed integer NOT NULL CHECK(indexed>=0), intercepts integer NOT NULL CHECK(intercepts>=0),
      row_count integer NOT NULL CHECK(row_count>=0), model_modality text NOT NULL,
      PRIMARY KEY(snapshot,name));
    CREATE VIEW clocks.local_catalog AS SELECT e.*,s.loaded,s.files FROM clocks.entry e
      JOIN clocks.snapshot s ON e.snapshot=s.digest WHERE s.active;
    """)


def downgrade():
    raise RuntimeError("Restore an earlier backup to preserve clock snapshots")
