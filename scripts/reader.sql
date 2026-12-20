-- Run as database owner after migration. Create ihp_reader separately.
GRANT USAGE ON SCHEMA catalog,bio,evidence TO ihp_reader;
GRANT SELECT ON public.alembic_version,catalog.public_sources,bio.public_entities,
    evidence.public_questions,evidence.visible TO ihp_reader;
