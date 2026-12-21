# Local explorer setup

This preview uses a tiny synthetic fixture. Do not point it at an existing research database. No external account, paid service, model or API token is required.

## Requirements

Python 3.12, uv, Node 24, npm and PostgreSQL 16 on loopback. Start with a fresh clone and two empty databases named ihp_dev and ihp_test. Create a separate ihp_restore for recovery checks. Keep the databases separate from analytics. Use local non-superuser owners, SCRAM authentication and a protected libpq password file. Never commit credentials.

Run from the repository root. The examples use PowerShell. On other platforms use the equivalent exported PGHOST, PGPORT, PGUSER and PGDATABASE values. Set PGUSER to the owner of the selected database. If using different owners, change PGUSER when switching databases.

```powershell
uv sync --frozen
npm ci --prefix apps/web --ignore-scripts
npm run build --prefix apps/web
$env:PGHOST='127.0.0.1'
$env:PGPORT='5432'
$env:PGUSER='ihp_dev'
$env:PGDATABASE='ihp_dev'
uv run --frozen alembic upgrade head
uv run --frozen python -m services.api.ingest --dry-run
uv run --frozen python -m services.api.ingest
uv run --frozen python -m services.api.ingest
```

Expect five entities, six synthetic revisions and an unchanged second import. To verify the five external labels against current OLS metadata, optionally run `uv run --frozen python -m services.api.reference`. It makes eight bounded HTTP requests and reports drift without changing records.

## Serve

Back up the existing database before upgrading to revision 0005. Create a separate LOGIN role ihp_workspace with a private password and CONNECT on ihp_dev. As the database owner run `psql -v ON_ERROR_STOP=1 -f scripts/workspace.sql`. Configure the workspace password in the local password file. The role can read selected catalog and literature views and write to workspace tables. The previous ihp_reader role stays read-only. Do not use the database owner to serve requests.

```powershell
$env:PGUSER='ihp_workspace'
uv run --frozen uvicorn services.api.main:app --host 127.0.0.1 --port 8711 --no-access-log
```

Visit [the explorer](http://127.0.0.1:8711/) and [API documentation](http://127.0.0.1:8711/docs). Stop the foreground server with Ctrl+C. Documentation assets may load externally. Never expose this local preview to the public network.

## Verify from another terminal

With PGHOST and PGPORT set as above, select the empty test database and its owner. The suite uses transactions and refuses a nonempty release table.

```powershell
$env:PGDATABASE='ihp_test'
$env:PGUSER='ihp_test'
uv run --frozen alembic upgrade head
uv run --frozen pytest -q
uv run --frozen ruff check services migrations tests
uv run --frozen ruff format --check services migrations tests
uv run --frozen python -m mypy --config-file pyproject.toml services
Set-Location apps/web
npx playwright install chromium
npm test
```

On Windows with Edge already installed, set `$env:IHP_EDGE='1'` instead of installing Chromium. Browser checks expect a populated server on port 8711. They exercise WebGL, picking, revision history, search, isolated layers and narrow-screen fallback.

## Recovery

As the dev owner run `pg_dump -Fc --no-acl -d ihp_dev -f /private/path/catalog.dump` outside the checkout. With a fresh empty ihp_restore and its own login, run `pg_restore -e --no-owner --no-acl -d ihp_restore /private/path/catalog.dump`. Verify the schema revision and compare counts, source checksums and entity identifiers. Reapply reviewed reader grants separately. Never restore over a live database.

## CI activation

The [workflow template](explorer-ci.yml.example) is inactive. A maintainer with workflow permission can review the actions, pin trusted versions and add it as .github/workflows/explorer.yml in a separate pull request. Run the local checks until that workflow is active.
With the preview running and the test connection configured, run `uv run --frozen python scripts/verify.py` from the repository root for a combined local check. The optional [offline model check](science/model-check.md) is separate.
