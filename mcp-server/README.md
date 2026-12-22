# IHP research tools for MCP clients

Explore the public IHP snapshot from Self or another client that supports MCP over standard input and output. Each client starts its own process. No website, open port, cloud key, PostgreSQL service or private IHP installation is needed. GitHub hosts the source code. There is no shared public API endpoint.

## Installation

Review the branch and pin a trusted commit before running local software. With Git, Python 3.12 or 3.13 and [uv](https://docs.astral.sh/uv/) installed, run these commands from the parent directory.

```sh
git clone --branch phase2/mcp https://github.com/relaxInStyle/incomplete-human.git
cd incomplete-human
uv sync --locked --project mcp-server
uv run --frozen --offline --project mcp-server python -B mcp-server/test_mcp.py
```

In a client using the mcpServers configuration format, replace both example paths with absolute paths in your checkout. On Windows, the command is the checkout's `mcp-server/.venv/Scripts/python.exe`. Forward slashes work in Windows JSON paths.

```json
{
  "mcpServers": {
    "ihp": {
      "command": "/absolute/path/incomplete-human/mcp-server/.venv/bin/python",
      "args": ["-I", "-B", "/absolute/path/incomplete-human/mcp-server/server.py"]
    }
  }
}
```

Restart the client after setup. To try it, ask it to find contrary findings for chemical reprogramming, inspect PMID 41589348 and explain which outcomes were measured in mice. Confirm that limitations and original links appear. For general client setup see the [official MCP Python SDK](https://github.com/modelcontextprotocol/python-sdk).

## Interface

| Tool | Input | Result |
| --- | --- | --- |
| search_entities | optional query | Matching ontology labels and accessions |
| get_entity | accession | Exact label and source |
| search_evidence | optional query, method, limit, offset | Ranked abstract digests with sources, population and limitations |
| get_evidence | identifier | Exact PMID or DOI match |
| get_relationships | identifier | Literal label mentions and correction links |
| get_open_questions | none | Proposed questions and resolution criteria |
| get_conflicting_evidence | same as search_evidence | Mixed, null, adverse or corrected reports for review |
| get_review_status | identifier | Snapshot review status for an article or question |

Method accepts all, chemical, factor, mechanism or reanalysis. A query may contain up to 160 characters. Search matches any keyword and returns at most ten results. Use next_offset to continue. An empty result describes coverage only. A correction or opposing result in another population does not prove a direct contradiction.

Read `ihp://catalog/overview` for counts and `ihp://research/instructions` for research guidance. The `review_evidence` prompt takes a topic. Tools return structured records with a text representation. There are no write, submission, model execution, web fetching or arbitrary file tools.

## Provenance and scope

The initial snapshot includes the [20 unreviewed abstract digests](../docs/STUDIES.md), five public ontology labels and [one proposed question](../QUESTIONS.md). The two public batch manifests supply study findings. citations.json contains bibliographic identifiers, titles, journal, first author surname, year and correction identifiers from Europe PMC metadata. questions.json reflects IHP-Q001. Update these indexes and rerun tests when source coverage changes. Corrections are a snapshot. Verify the publication before using any claim. No live private records or full texts are included.

The server reads fixed files in this checkout. It is a local program with the operating system permissions of the launching account. Run a reviewed version with minimal permissions. No public network service, remote authentication or shared traffic monitoring is configured.

## Self

The optional [adapter](life_adapter.py) is installed in the local LIFE project as ihp_bridge.py. It expects sibling project directories named LIFE and Incomplete Human with the IHP checkout inside the latter. The bridge uses the MCP environment and sends the explicit command argument through a pipe. No personal context or provider keys are needed. The local desktop and console save each query and reply in Self's journal. Follow-up answers may use recent context, which can be truncated.

- `/ihp TET2` searches the study snapshot.
- `/ihp 41589348` retrieves one study.
- `/ihp contrary chemical` looks for mixed or adverse findings and corrections.
- `/ihp status 36638792` checks the linked correction.
- `/ihp questions`, `/ihp entity nucleus`, `/ihp term CL:0000057` and `/ihp related CL:0000057` inspect questions and ontology records.

The IHP lookup button prepares the command for inspection. Send runs it. The bridge never submits findings or starts background research.
