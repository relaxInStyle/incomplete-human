import { useState } from "react";
type Hit = { label: string; text: string; url: string };
export function ToolSearch({ include }: { include: (s: string) => void }) {
  const [q, edit] = useState(""),
    [hits, list] = useState<Hit[]>([]),
    [note, say] = useState("");
  async function search() {
    const words =
      q
        .toLowerCase()
        .match(/[a-z0-9_-]+/g)
        ?.filter(
          (w) =>
            w.length >= 3 &&
            ![
              "what",
              "the",
              "show",
              "find",
              "for",
              "does",
              "and",
              "are",
              "about",
              "which",
              "tell",
              "gene",
              "clock",
              "clocks",
            ].includes(w),
        ) || [];
    if (!words.length) {
      say("Include a gene symbol or topic.");
      list([]);
      return;
    }
    const matches = (s: string) =>
      words.some((w) => s.toLowerCase().includes(w));
    const results: Hit[] = [];
    let missing = 0;
    for (const path of ["genome", "studies", "publications", "clocks"]) {
      try {
        const r = await fetch("/api/v1/" + path);
        if (!r.ok) throw Error();
        const d = await r.json();
        if (path === "genome") {
          for (const g of d.genes)
            if (matches(g.symbol + " " + g.title))
              results.push({
                label: g.symbol,
                text:
                  g.title +
                  " · " +
                  g.id +
                  " · GRCh38 chr" +
                  g.chrom +
                  ":" +
                  g.start +
                  "-" +
                  g.end,
                url: "/?genome#" + g.symbol,
              });
        } else if (path === "studies") {
          for (const s of d)
            if (matches(JSON.stringify([s.csl, s.finding])))
              results.push({
                label: "PMID " + s.pmid,
                text:
                  "Unreviewed abstract digest · " +
                  s.finding.population +
                  " · " +
                  s.finding.finding +
                  " Limit: " +
                  s.finding.limit +
                  " " +
                  s.finding.relationship,
                url: s.provenance.source,
              });
        } else if (path === "publications") {
          for (const p of d)
            if (matches(p.citation + " " + p.doi))
              results.push({
                label: p.doi,
                text: p.citation,
                url: "https://doi.org/" + p.doi,
              });
        } else
          for (const c of d.entries)
            if (matches(c.name + " " + c.description))
              results.push({
                label: c.name,
                text: c.modality + " · " + c.year + " · " + c.doi,
                url: "/?clocks#" + encodeURIComponent(c.name),
              });
      } catch {
        missing++;
      }
    }
    list(results.slice(0, 8));
    say(
      results.length +
        " matches · up to 8 shown" +
        (missing ? " · " + missing + " catalogs unavailable" : ""),
    );
  }
  return (
    <div>
      <div className="htabs">
        <input
          aria-label="Local research query"
          value={q}
          onChange={(e) => edit(e.target.value)}
          placeholder="What is TET2?"
          onKeyDown={(e) => {
            if (e.key === "Enter") void search();
          }}
        />
        <button onClick={search}>Search IHP</button>
      </div>
      <small>
        {note || "Search gene and clock records locally, without a model."}
      </small>
      {hits.map((h) => (
        <div className="hrow" key={h.url}>
          <a href={h.url} target="_blank" rel="noreferrer">
            {h.label} ↗
          </a>
          <span>{h.text}</span>
          <button
            onClick={() =>
              include(q + "\nIHP lookup · " + h.label + " · " + h.text)
            }
          >
            Include in message
          </button>
        </div>
      ))}
    </div>
  );
}
