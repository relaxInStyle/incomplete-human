import os

from sqlalchemy import URL, create_engine

name = os.getenv("PGDATABASE")
if name not in ("ihp_dev", "ihp_test", "ihp_restore") or os.getenv("PGHOST") not in (
    "127.0.0.1",
    "localhost",
):
    raise RuntimeError(
        "Set PGHOST=127.0.0.1 and PGDATABASE to an isolated IHP database"
    )
engine = create_engine(
    URL.create(
        "postgresql+psycopg",
        database=name,
        host=os.environ["PGHOST"],
        port=int(os.getenv("PGPORT", "5432")),
        username=os.environ["PGUSER"],
    ),
    pool_pre_ping=True,
    connect_args={"connect_timeout": 5},
)
