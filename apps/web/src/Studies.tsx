import { useState, useEffect } from "react";
type Study = {
  pmid: string;
  doi: string;
  batch: number;
  revision: number;
  locator: string;
  excerpt: string | null;
  rights: string;
  csl: {
    title: string;
    "container-title": string;
    issued: { "date-parts": number[][] };
    author: { family?: string; literal?: string }[];
  };
  finding: {
    method: string;
    population: string;
    outcome: string;
    finding: string;
    limit: string;
    result: string;
  };
  provenance: {
    chemical_flag: boolean;
    participant_check: string;
    source: string;
    alerts: { id: string; type: string }[];
  };
};
function download(data: unknown, name: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.download = name;
  a.href = url;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export function Studies({
  refs,
  attach,
}: {
  refs: string[];
  attach: (s: string) => void;
}) {
  const [rows, set] = useState<Study[]>([]),
    [failed, fail] = useState(false),
    [q, search] = useState(""),
    [filter, choose] = useState("All");
  useEffect(() => {
    if (location.hash === "#studies")
      document.getElementById("studies")?.scrollIntoView();
  }, [rows]);
  useEffect(() => {
    fetch("/api/v1/studies")
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then(set)
      .catch(() => fail(true));
  }, []);
  const shown = rows.filter(
    (s) =>
      (filter === "All" ||
        (filter === "Chemical" && s.finding.method === "chemical") ||
        (filter === "Mixed or adverse" && s.finding.result !== "signal") ||
        (filter === "Corrections" && s.provenance.alerts.length) ||
        filter === "Batch " + s.batch) &&
      JSON.stringify([s.csl, s.finding])
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  return (
    <details
      id="studies"
      open={location.hash === "#studies"}
      className="registry studies"
    >
      <summary>Reprogramming evidence · {rows.length} studies</summary>
      <p>
        Related to the SL-100 research question. None of these abstracts
        establishes the identity, human efficacy or safety of SL-100.
        AI-assisted summaries await independent review.
      </p>
      {failed ? (
        <p>Study collection unavailable. Check the local import.</p>
      ) : (
        <>
          <div className="htabs">
            {[
              "All",
              "Chemical",
              "Mixed or adverse",
              "Corrections",
              "Batch 1",
              "Batch 2",
            ].map((f) => (
              <button
                key={f}
                aria-pressed={f === filter}
                onClick={() => choose(f)}
              >
                {f}
              </button>
            ))}
          </div>
          <input
            aria-label="Find a study"
            placeholder="TET2, H3K27me3, author or DOI"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <div className="htabs">
            <b>{shown.length} results</b>
            <button
              disabled={!shown.length}
              onClick={() =>
                download(
                  shown.map((s) => s.csl),
                  "ihp-reprogramming.csl.json",
                )
              }
            >
              Export CSL-JSON
            </button>
            <button
              disabled={!shown.length}
              onClick={() => download(shown, "ihp-digests.json")}
            >
              Export study records
            </button>
          </div>
          {shown.map((s) => (
            <details key={s.pmid} className="wsource">
              <summary>
                <small>
                  {s.csl["container-title"]} ·{" "}
                  {s.csl.issued["date-parts"][0][0]} · {s.finding.method} ·{" "}
                  {s.finding.result}
                </small>
                <br />
                {s.csl.title}
              </summary>
              <p>
                {s.csl.author[0].family || s.csl.author[0].literal} et al. ·{" "}
                {s.finding.population}
              </p>
              {s.provenance.alerts.map((a) => (
                <a
                  key={a.id}
                  href={"https://pubmed.ncbi.nlm.nih.gov/" + a.id + "/"}
                  target="_blank"
                  rel="noreferrer"
                >
                  Review {a.type} PMID {a.id} ↗
                </a>
              ))}
              <h2>{s.finding.outcome}</h2>
              <p>{s.finding.finding}</p>
              <p>
                <b>Limit</b> · {s.finding.limit}
              </p>
              {s.excerpt && (
                <blockquote>“{s.excerpt}” · CC BY, abstract excerpt</blockquote>
              )}
              <small>
                {s.locator} · Batch {s.batch} · Revision {s.revision}
              </small>
              {s.provenance.chemical_flag !==
                (s.finding.method === "chemical") && (
                <p>
                  Model flag and source assessment disagree on chemical
                  classification. Review required.
                </p>
              )}
              <div className="htabs">
                <a href={s.provenance.source} target="_blank" rel="noreferrer">
                  Abstract · {s.pmid} ↗
                </a>
                <a
                  href={"https://doi.org/" + s.doi}
                  target="_blank"
                  rel="noreferrer"
                >
                  Paper ↗
                </a>
                <button
                  disabled={refs.includes(s.doi) || refs.includes(s.pmid)}
                  onClick={() => attach(s.doi)}
                >
                  Link study {s.pmid}
                </button>
              </div>
            </details>
          ))}
        </>
      )}
    </details>
  );
}
