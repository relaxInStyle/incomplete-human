import { useState, useEffect } from "react";
export type Assessment = {
  prerequisite?: string;
  source: string;
  group: string;
  direction: string;
  reason: string;
  claim: string;
};
export type Publication = { doi: string; citation: string; clocks: string[] };
export const directions = [
  "Unassessed",
  "Supports",
  "Challenges",
  "Inconclusive",
];
export const validRef = (s: string) =>
  /^(?:[1-9]\d{0,8}|10\.\d{4,9}\/[-a-zA-Z0-9._;()/:]+)$/.test(s);
export const link = (s: string) =>
  s.startsWith("10.")
    ? "https://doi.org/" + s
    : "https://pubmed.ncbi.nlm.nih.gov/" + s + "/";
export function EvidencePanel({
  refs,
  claim,
  items,
  update,
  attach,
}: {
  refs: string[];
  claim: string;
  items: Assessment[];
  update: (items: Assessment[]) => void;
  attach: (id: string) => void;
}) {
  const [papers, set] = useState<Publication[]>([]),
    [q, search] = useState(""),
    [failed, fail] = useState(false);
  useEffect(() => {
    fetch("/api/v1/publications")
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then(set)
      .catch(() => fail(true));
  }, []);
  const matches = papers.filter((p) =>
    [p.citation, p.doi, ...p.clocks]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  );
  const groups = new Map<string, Set<string>>();
  const dependencies = new Map<string, Map<string, Set<string>>>();
  let assessed = 0;
  let indirect = 0;
  for (const a of items) {
    const condition = a.prerequisite?.trim().toLowerCase();
    if (condition && a.claim === claim && !dependencies.has(condition))
      dependencies.set(condition, new Map());
    if (
      !refs.includes(a.source) ||
      !claim.trim() ||
      a.claim !== claim ||
      !a.reason.trim() ||
      !a.group.trim() ||
      !directions.slice(1).includes(a.direction)
    )
      continue;
    const g = a.group.trim().toLowerCase();
    const target = condition ? dependencies.get(condition)! : groups;
    if (condition) indirect++;
    if (!target.has(g)) target.set(g, new Set());
    target.get(g)!.add(a.direction);
    assessed++;
  }
  const count = (label: string) =>
    [...groups.values()].filter((s) => s.size === 1 && s.has(label)).length;
  const yes = count("Supports"),
    no = count("Challenges"),
    n = groups.size;
  return (
    <>
      <details className="registry">
        <summary>
          Clock publication registry · {papers.length} DOI records
        </summary>
        <p>
          {failed
            ? "Local registry unavailable."
            : "Citations from the active clock snapshot. Grouped by DOI. A linked clock does not establish replication."}
        </p>
        <input
          aria-label="Search publications"
          value={q}
          placeholder="Author, clock or DOI"
          onChange={(e) => search(e.target.value)}
        />
        <p>{matches.length} matches · first 8 shown</p>
        {matches.slice(0, 8).map((p) => (
          <div className="wsource" key={p.doi}>
            <a href={link(p.doi)} target="_blank" rel="noreferrer">
              {p.citation} ↗
            </a>
            <p>{p.clocks.join(", ")}</p>
            <button
              disabled={refs.includes(p.doi)}
              onClick={() => attach(p.doi)}
            >
              Attach DOI {p.doi}
            </button>
          </div>
        ))}
      </details>
      {refs.length > 0 && (
        <div className="evidenceScore">
          <h2>Evidence for your question</h2>
          <p>
            {claim ||
              "Enter a specific question or claim before rating publications."}
          </p>
          <b>
            {n
              ? yes +
                " of " +
                n +
                " groups support · " +
                Math.round((100 * yes) / n) +
                "%"
              : "No assessed groups"}
          </b>
          <p>
            {no} challenge · {n - yes - no} mixed or inconclusive ·{" "}
            {refs.length - assessed} sources awaiting assessment · {indirect}{" "}
            assessed against prerequisites
          </p>
          <small>
            Direct support share v1 describes your ratings. It cannot estimate
            the probability of a hypothesis. Give papers using the same cohort
            or dataset the same group. Each group counts once. Mixed findings
            stay in the denominator.
          </small>
          {dependencies.size > 0 && (
            <div>
              <h2>Required assumptions</h2>
              <p>
                These groups assess an assumption separately. They do not count
                as direct support for the main question.
              </p>
              {[...dependencies].map(([condition, buckets]) => {
                const support = [...buckets.values()].filter(
                  (s) => s.size === 1 && s.has("Supports"),
                ).length;
                const conflicts = [...buckets.values()].filter((s) =>
                  s.has("Challenges"),
                ).length;
                return (
                  <p key={condition}>
                    <b>{condition}</b> ·{" "}
                    {buckets.size
                      ? support +
                        " of " +
                        buckets.size +
                        " groups support · " +
                        conflicts +
                        " with challenges"
                      : "Awaiting evidence"}
                  </p>
                );
              })}
            </div>
          )}
          {refs.map((source) => {
            const a = items.find((x) => x.source === source) ?? {
              source,
              group: "",
              claim,
              direction: "Unassessed",
              reason: "",
            };
            const stale = a.claim !== claim;
            function patch(ch: Partial<Assessment>) {
              update([
                ...items.filter((x) => x.source !== source),
                { ...a, ...ch },
              ]);
            }
            return (
              <div key={source} className="wsource">
                <b>{source}</b>
                <input
                  aria-label={"Prerequisite " + source}
                  maxLength={500}
                  value={a.prerequisite ?? ""}
                  placeholder="Required assumption (blank for direct evidence)"
                  onChange={(e) =>
                    patch({
                      prerequisite: e.target.value,
                      direction: "Unassessed",
                    })
                  }
                />
                {stale && (
                  <p>
                    Question changed. Excluded until reviewed. Previous question
                    · {a.claim}{" "}
                    <button onClick={() => patch({ claim })}>
                      Confirm for current question
                    </button>
                  </p>
                )}
                <div className="htabs">
                  <input
                    aria-label={"Evidence group " + source}
                    placeholder="Cohort or dataset"
                    value={a.group}
                    onChange={(e) => patch({ group: e.target.value })}
                  />
                  <select
                    aria-label={"Assessment " + source}
                    value={a.direction}
                    onChange={(e) => patch({ direction: e.target.value })}
                  >
                    {directions.map((d) => (
                      <option key={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <textarea
                  rows={2}
                  aria-label={"Evidence note " + source}
                  placeholder="Which result or figure supports your assessment?"
                  value={a.reason}
                  onChange={(e) => patch({ reason: e.target.value })}
                />
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
