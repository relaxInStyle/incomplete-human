GRANT USAGE ON SCHEMA workspace,catalog,bio,evidence,clocks TO ihp_workspace;
GRANT SELECT ON public.alembic_version,catalog.public_sources,bio.public_entities,
 evidence.public_questions,evidence.visible,clocks.local_catalog TO ihp_workspace;
GRANT SELECT,INSERT ON workspace.researcher,workspace.version,workspace.event TO ihp_workspace;
GRANT SELECT,INSERT,DELETE ON workspace.session TO ihp_workspace;
GRANT SELECT,INSERT,UPDATE,DELETE ON workspace.project TO ihp_workspace;
GRANT USAGE ON SCHEMA literature TO ihp_workspace;
GRANT SELECT ON literature.current TO ihp_workspace;
