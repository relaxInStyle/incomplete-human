"""Optional LIFE adapter. Install as ihp_bridge.py next to life.py."""

import os
import subprocess
from pathlib import Path

ROOT = (
    Path(__file__).resolve().parent.parent
    / "Incomplete Human"
    / "incomplete-human"
    / "mcp-server"
)
HELP = (
    "IHP public snapshot. Type /ihp followed by keywords or a PMID.\n"
    "Examples: /ihp TET2 · /ihp contrary chemical · /ihp questions · /ihp status 36638792 · /ihp related CL:0000057\n"
    "Only the text after /ihp goes to the local MCP client. No online lookup."
)


def lookup(query, stopped=lambda: False):
    if stopped():
        raise InterruptedError("Self stopped.")
    if not query or query == "help":
        return HELP
    if not query.isprintable() or len(query) > 160:
        raise ValueError("Use a single IHP search line of up to 160 characters.")
    python = ROOT / ".venv" / "Scripts" / "python.exe"
    client = ROOT / "client.py"
    if not python.is_file() or not client.is_file():
        raise OSError("Local IHP MCP installation unavailable.")
    allowed = {
        "SYSTEMROOT",
        "WINDIR",
        "TEMP",
        "TMP",
        "PATH",
        "COMSPEC",
        "USERPROFILE",
        "LOCALAPPDATA",
        "APPDATA",
        "PATHEXT",
    }
    env = {k: v for k, v in os.environ.items() if k.upper() in allowed}
    try:
        with subprocess.Popen(
            [str(python), "-I", "-B", str(client)],
            cwd=ROOT,
            env=env,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
        ) as process:
            payload = query.encode("utf8")
            for _ in range(160):
                try:
                    out, _ = process.communicate(payload, timeout=0.25)
                    break
                except subprocess.TimeoutExpired:
                    payload = None
                    if stopped():
                        process.kill()
                        process.communicate()
                        raise InterruptedError("Self stopped.")
            else:
                process.kill()
                process.communicate()
                raise OSError("IHP lookup timed out.")
            if process.returncode or not out or len(out) > 24000:
                raise OSError("IHP lookup did not complete. Check the local MCP setup.")
    except FileNotFoundError:
        raise OSError("IHP installation unavailable.") from None
    if stopped():
        raise InterruptedError("Self stopped.")
    return out.decode("utf8")


def journal_lookup(db, line, stopped):
    result = lookup(line.partition(" ")[2].strip(), stopped)
    db.execute(
        "INSERT INTO journal(kind,body) VALUES('Max',%s),('Self',%s)", (line, result)
    )
    return result
