import json
import sys
import unittest
from pathlib import Path

from client import display, parse
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client


class Protocol(unittest.IsolatedAsyncioTestCase):
    async def test_stdio(self):
        params = StdioServerParameters(
            command=sys.executable,
            args=["-I", "-B", str(Path(__file__).with_name("server.py"))],
        )
        async with stdio_client(params) as (r, w), ClientSession(r, w) as client:
            init = await client.initialize()
            self.assertTrue(init.protocolVersion)
            tools = (await client.list_tools()).tools
            self.assertEqual(
                {t.name for t in tools},
                {
                    "search_evidence",
                    "get_evidence",
                    "get_review_status",
                    "get_conflicting_evidence",
                    "search_entities",
                    "get_entity",
                    "get_open_questions",
                    "get_relationships",
                },
            )
            self.assertTrue(
                all(
                    t.annotations.readOnlyHint and not t.annotations.openWorldHint
                    for t in tools
                )
            )

            async def call(name, **args):
                result = await client.call_tool(name, args)
                self.assertFalse(result.isError, result.content)
                return result.structuredContent

            page = await call("search_evidence", limit=10)
            rest = await call("search_evidence", limit=10, offset=page["next_offset"])
            all_rows = page["items"] + rest["items"]
            self.assertEqual(len({r["pmid"] for r in all_rows}), 20)
            self.assertIsNone(rest["next_offset"])
            self.assertTrue(
                all(
                    r["review"] == "unreviewed" and r["limit"] and "excerpt" not in r
                    for r in all_rows
                )
            )
            self.assertEqual(
                (await call("search_evidence", method="chemical"))["total"], 5
            )
            self.assertEqual(
                (await call("search_evidence", query="TET2"))["items"][0]["pmid"],
                "33268865",
            )
            self.assertIn(
                "41589348",
                display(await call("get_conflicting_evidence", method="chemical")),
            )
            self.assertEqual(
                (
                    await call(
                        "get_evidence", identifier="https://doi.org/10.1111/ACEL.70390"
                    )
                )["record"]["pmid"],
                "41589348",
            )
            self.assertIn(
                "38428398",
                display(await call("get_review_status", identifier="36638792")),
            )
            self.assertTrue(
                (await call("get_relationships", identifier="CL:0000057"))["items"]
            )
            self.assertEqual(
                (await call("search_entities", query="nucleus"))["items"][0][
                    "accession"
                ],
                "GO:0005634",
            )
            self.assertEqual(
                (await call("get_entity", accession="CL:0000057"))["record"]["label"],
                "fibroblast",
            )
            self.assertIn("IHP-Q001", display(await call("get_open_questions")))
            for bad in (
                {"limit": 11},
                {"offset": -1},
                {"query": "x" * 161},
                {"method": "other"},
            ):
                self.assertTrue(
                    (await client.call_tool("search_evidence", bad)).isError
                )
            self.assertTrue((await client.call_tool("write_project", {})).isError)
            self.assertIsNone(
                (await call("get_evidence", identifier="../.env"))["record"]
            )
            self.assertEqual(
                (await call("search_evidence", query="zzzz-unavailable"))["items"], []
            )
            overview = await client.read_resource("ihp://catalog/overview")
            self.assertEqual(json.loads(overview.contents[0].text)["studies"], 20)
            self.assertEqual(len((await client.list_resources()).resources), 2)
            self.assertIn(
                "instructions",
                (await client.read_resource("ihp://research/instructions"))
                .contents[0]
                .text,
            )
            self.assertTrue(
                (
                    await client.get_prompt("review_evidence", {"topic": "fibroblasts"})
                ).messages
            )

    def test_bridge(self):
        self.assertEqual(parse("questions"), ("get_open_questions", {}))
        self.assertEqual(parse("study 37437248")[0], "get_evidence")
        self.assertEqual(parse("contrary chemical")[0], "get_conflicting_evidence")
        with self.assertRaises(ValueError):
            parse("a\nb")


if __name__ == "__main__":
    unittest.main()
