# Biological Clock Explorer

This optional catalog compares model descriptions from a local LongevityClaw installation. It does not run clocks or accept personal data. The API is disabled unless explicitly enabled. Keep the server on loopback on a trusted single-user machine. Other local processes can read the endpoint while enabled.

## Prepare an authorized snapshot

Follow [local setup](LOCAL.md) through migration 0003 for both development and test. Use an authorized local copy of CLOCKSdata and its Python installation with pandas and PyArrow. Keep the extracted JSON and all backups in an access-controlled folder outside Git.

1. Run the LongevityClaw Python interpreter with `-I -B scripts/clock_metadata.py PATH_TO_CLOCKSdata` from the repository root. Redirect stdout to a private UTF-8 JSON file. The adapter reads two Parquet files, counts unique non-intercept feature IDs and records both file hashes. No coefficients, feature identities or personal measurements are exported.
2. As the development database owner run `uv run --frozen python -m services.api.clocks PRIVATE_JSON_PATH` twice. This adapter expects exactly 233 unique names for the reviewed file layout. A changed snapshot keeps prior releases. Repeating the active one returns unchanged.
3. Only on the private development database, grant USAGE on schema clocks and SELECT on clocks.local_catalog to ihp_reader. Do not grant the reader access to the underlying tables.
4. Build the app and start the reader server per the local guide with IHP_LOCAL_CLOCKS=1. Open [Clocks](http://127.0.0.1:8711/?clocks). Select Compare, then select another row. Set IHP_CLOCK_CHECK=1 for the installed-catalog browser test. Unset IHP_LOCAL_CLOCKS and restart to disable the route.

## Interpretation

The list shows unique indexed feature IDs. Some reported counts include an intercept. The detail panel preserves the reported total and separates intercept rows. Model year, modality, citation and DOI come from the source. They are unreviewed and may disagree with publications. No clock has been evaluated for accuracy, clinical use or applicability here. Source access does not establish redistribution rights.

Back up the clocks schema separately with pg_dump and verify the active snapshot digest and row count after restoring into an empty recovery schema. Never commit the extracted files or export the local API to a hosted deployment.
