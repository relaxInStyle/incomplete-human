"""Run local quality gates with an already-migrated, empty ihp_test."""

import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "apps/web"


def run(*cmd, cwd=ROOT):
    print("+", *cmd, flush=True)
    subprocess.run(cmd, cwd=cwd, check=True)


if __name__ == "__main__":
    if os.environ.get("PGDATABASE") != "ihp_test":
        raise SystemExit("Set PGDATABASE=ihp_test and supply the isolated test login.")
    py = sys.executable
    folders = ["services", "tests", "migrations", "scripts"]
    run(py, "-m", "ruff", "check", *folders)
    run(py, "-m", "ruff", "format", "--check", *folders)
    run(py, "-m", "mypy", "--config-file", "pyproject.toml", "services")
    run(py, "-m", "pytest", "-q")
    npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
    if not npm:
        raise SystemExit("Install Node and npm first")
    run(npm, "run", "build", cwd=WEB)
    run(npm, "test", cwd=WEB)
