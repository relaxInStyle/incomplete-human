"""Small MCP client for local companions. One explicit query on stdin."""

import asyncio
import json
import sys
from pathlib import Path

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

SERVER = Path(__file__).resolve().with_name("server.py")


def parse(message):
    query = message.strip()
    if not query or len(query) > 160 or not query.isprintable():
        raise ValueError("Use one line of 1–160 characters.")
    cmd, _, arg = query.partition(" ")
    cmd = cmd.casefold()
    arg = arg.strip()
    if cmd == "questions" and not arg:
        return "get_open_questions", {}
    if cmd == "entity":
        return "search_entities", {"query": arg}
    if cmd == "term":
        return "get_entity", {"accession": arg}
    if cmd == "related":
        return "get_relationships", {"identifier": arg}
    if cmd == "status":
        return "get_review_status", {"identifier": arg}
    if cmd == "contrary":
        return "get_conflicting_evidence", {"query": arg, "limit": 3}
    if (
        cmd == "study"
        or query.isdigit()
        or query.lower().startswith(("10.", "pmid:", "https://doi.org/"))
    ):
        return "get_evidence", {"identifier": arg if cmd == "study" else query}
    return "search_evidence", {"query": query, "limit": 3}


async def request(message):
    name, args = parse(message)
    params = StdioServerParameters(
        command=sys.executable, args=["-I", "-B", str(SERVER)]
    )
    async with (
        asyncio.timeout(25),
        stdio_client(params) as (reader, writer),
        ClientSession(reader, writer) as client,
    ):
        await client.initialize()
        result = await client.call_tool(name, args)
        if result.isError or result.structuredContent is None:
            raise ValueError("IHP lookup failed. Check the identifier.")
        return result.structuredContent


def display(data):
    lines = ["IHP · local public snapshot · unreviewed"]
    if "record" in data:
        rows = [data["record"]] if data["record"] else []
    elif "items" in data:
        rows = data["items"]
    else:
        rows = [data]
    if not rows:
        lines.append(
            "No match in this snapshot. This does not establish a scientific gap."
        )
    for row in rows:
        if "finding" in row:
            lines.append(
                f"{row['pubmed']} · {row['first_author']} ({row['year']}) · {row['population']}\n{row['finding']}\nLimit · {row['limit']}"
            )
            if row["corrections"]:
                lines.append("Review correction · " + " ".join(row["corrections"]))
        elif "question" in row:
            lines.append(
                f"{row['id']} · {row['status']} · {row['question']}\n{row['resolution']}"
            )
        else:
            lines.append(json.dumps(row, ensure_ascii=False))
    if data.get("next_offset") is not None:
        lines.append(
            f"Showing {len(rows)} of {data['total']}. Narrow your search to refine results."
        )
    if data.get("interpretation"):
        lines.append(data["interpretation"])
    if data.get("scope"):
        lines.append(data["scope"])
    return "\n\n".join(lines)


if __name__ == "__main__":
    query = sys.stdin.buffer.read(1024).decode("utf8")
    try:
        sys.stdout.buffer.write(display(asyncio.run(request(query))).encode("utf8"))
    except (ExceptionGroup, ValueError, TimeoutError, OSError):
        sys.exit(
            "IHP lookup unavailable. Check the query, local installation and MCP environment."
        )
