import { useEffect, useState } from "react";
import {
  Atom,
  Orbit,
  Clock3,
  Search,
  ExternalLink,
  ArrowLeftRight,
  X,
  Database,
  ArrowUpRight,
} from "lucide-react";
import "./clocks.css";
import { marks } from "./histones/content";
import { useLinks, type Link } from "./links";

type Clock = {
  name: string;
  modality: string;
  description: string;
  year: number;
  reported: number;
  indexed: number;
  intercepts: number;
  row_count: number;
  model_modality: string;
  citation: string;
  doi: string;
};
type Snapshot = {
  entries: Clock[];
  snapshot: string;
  loaded: string;
  files: Record<string, string>;
};
const names: Record<string, string> = {
  methylation: "DNA methylation",
  proteomics: "Proteomics",
  histone_mark: "Histone marks",
  transcriptomics: "Transcriptomics",
  atac: "ATAC",
  blood_chemistry: "Blood chemistry",
};
const colors: Record<string, string> = {
  methylation: "#72e3cc",
  proteomics: "#a995fc",
  histone_mark: "#fab980",
  transcriptomics: "#7ec4ff",
  atac: "#fb99b2",
  blood_chemistry: "#d3dd7d",
};
const fmt = (n: number) => n.toLocaleString("en-US");
function Card({
  clock: c,
  links,
}: {
  clock: Clock;
  links: Link[] | undefined;
}) {
  const mismatch =
    c.row_count !== c.reported ||
    c.reported !== c.indexed + c.intercepts ||
    c.model_modality !== c.modality;
  return (
    <section className="clockcard">
      <small style={{ color: colors[c.modality] }}>
        {names[c.modality] ?? c.modality} · {c.year}
      </small>
      <h2>{c.name}</h2>
      <p>{c.description}</p>
      {c.modality === "histone_mark" &&
        marks
          .filter((m) => c.description.split(" ")[0] === m.code)
          .map((m) => (
            <a key={m.code} href={"/?histones#" + m.code}>
              Explore {m.code} on histone H3 <ArrowUpRight />
            </a>
          ))}
      <dl>
        {[
          ["Reported count", c.reported],
          ["Unique feature IDs", c.indexed],
          ["Intercept rows", c.intercepts],
        ].map(([key, n]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{fmt(Number(n))}</dd>
          </div>
        ))}
      </dl>
      {mismatch ? (
        <p className="warn">
          Source counts or modalities differ. Review required.
        </p>
      ) : (
        <p className="explain">
          {c.intercepts
            ? "The reported count includes the intercept."
            : "No separate intercept row was found."}
        </p>
      )}
      <h3>Genome examples</h3>
      {links?.length ? (
        <>
          <p>
            Source annotations matching the teaching selection. These links do
            not establish causation.
          </p>
          <div className="genechips">
            {links.map((l) => (
              <a key={l.symbol} href={"/?genome#" + l.symbol}>
                {l.symbol}
              </a>
            ))}
          </div>
        </>
      ) : (
        <p>
          {links
            ? "No matching symbol in this small selection."
            : "Local feature links unavailable."}
        </p>
      )}
      <h3>Source citation</h3>
      <p>{c.citation}</p>
      {/^https:\/\/doi\.org\/10\./i.test(c.doi) && (
        <a href={c.doi} target="_blank" rel="noreferrer">
          Open publication <ExternalLink />
        </a>
      )}
    </section>
  );
}
export function Clocks() {
  const links = useLinks();
  const [data, set] = useState<Snapshot>(),
    [err, failed] = useState(false);
  const [q, search] = useState(""),
    [mod, filter] = useState(""),
    [year, change] = useState(""),
    [sort, order] = useState("Name");
  const [chosen, select] = useState(location.hash.slice(1)),
    [pinned, pin] = useState<Clock>();
  useEffect(() => {
    document.title = "Biological Clock Explorer · IHP";
    fetch("/api/v1/clocks", { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then(set)
      .catch(() => failed(true));
  }, []);
  const all = data?.entries ?? [];
  const mods = Array.from(new Set(all.map((c) => c.modality)))
    .map((key) => ({
      key,
      count: all.filter((c) => c.modality === key).length,
    }))
    .sort((a, b) => b.count - a.count);
  const years = Array.from(new Set(all.map((c) => c.year))).sort(
    (a, b) => b - a,
  );
  const list = all.filter(
    (c) =>
      (!mod || mod === c.modality) &&
      (!year || year === String(c.year)) &&
      [c.name, c.description, c.citation, c.doi]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  if (sort === "Newest") list.sort((a, b) => b.year - a.year);
  if (sort === "Most features") list.sort((a, b) => b.indexed - a.indexed);
  const current =
    list.find((c) => encodeURIComponent(c.name) === chosen) ?? list[0];
  function choose(c: Clock) {
    const key = encodeURIComponent(c.name);
    select(key);
    history.replaceState(null, "", "#" + key);
  }
  function reset() {
    search("");
    filter("");
    change("");
    order("Name");
  }
  return (
    <div className="clockpage">
      <header>
        <div className="brand">
          <Atom />
          The Incomplete Human Project
        </div>
        <a href="/">
          <Orbit /> Cell explorer
        </a>
        <a href="/?epigenetics">Epigenetics</a>
      </header>
      <div className="clockwrap">
        <div className="clocktitle">
          <div>
            <small>
              <Clock3 /> LongevityClaw · Local catalog
            </small>
            <h1>Biological Clock Explorer</h1>
          </div>
          {data && (
            <span>
              {all.length} clocks · {mods.length} modalities · {years.at(-1)}–
              {years[0]}
            </span>
          )}
        </div>
        {err ? (
          <p role="alert">
            Clock catalog unavailable. Check the local import and reader
            configuration.{" "}
            <button onClick={() => location.reload()}>Retry</button>
          </p>
        ) : !data ? (
          <p>Loading local catalog…</p>
        ) : (
          <>
            <div className="clocklayout">
              <section className="catalog">
                <div className="filters">
                  <label>
                    <Search />
                    <input
                      aria-label="Search clocks"
                      placeholder="Clock, author or DOI"
                      value={q}
                      onChange={(e) => search(e.target.value)}
                    />
                  </label>
                  <select
                    aria-label="Clock year"
                    value={year}
                    onChange={(e) => change(e.target.value)}
                  >
                    <option value="">All years</option>
                    {years.map((y) => (
                      <option key={y}>{y}</option>
                    ))}
                  </select>
                  <select
                    aria-label="Sort clocks"
                    value={sort}
                    onChange={(e) => order(e.target.value)}
                  >
                    {["Name", "Newest", "Most features"].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="modalities">
                  <button aria-pressed={!mod} onClick={() => filter("")}>
                    All {all.length}
                  </button>
                  {mods.map(({ key, count }) => (
                    <button
                      key={key}
                      aria-pressed={mod === key}
                      onClick={() => filter(mod === key ? "" : key)}
                    >
                      <i style={{ background: colors[key] }} />
                      {names[key] ?? key} {count}
                    </button>
                  ))}
                </div>
                <div className="clockrow colhead">
                  <span>Clock ({list.length})</span>
                  <span>Modality</span>
                  <span>Year</span>
                  <span>Features</span>
                </div>
                <div className="clocklist">
                  {list.map((c) => (
                    <button
                      key={c.name}
                      className="clockrow"
                      aria-pressed={current === c}
                      onClick={() => choose(c)}
                    >
                      <span>{c.name}</span>
                      <span style={{ color: colors[c.modality] }}>
                        {names[c.modality] ?? c.modality}
                      </span>
                      <span>{c.year}</span>
                      <span>{fmt(c.indexed)}</span>
                    </button>
                  ))}
                  {!list.length && (
                    <div className="nothing">
                      No matching clocks.
                      <button onClick={reset}>Clear filters</button>
                    </div>
                  )}
                </div>
              </section>
              <section className="inspection" aria-live="polite">
                <div className="compare">
                  <strong>Unreviewed</strong>
                  {pinned ? (
                    <button onClick={() => pin(undefined)}>
                      <X />
                      End comparison
                    </button>
                  ) : (
                    current && (
                      <button onClick={() => pin(current)}>
                        <ArrowLeftRight />
                        Compare
                      </button>
                    )
                  )}
                </div>
                {pinned === current && pinned && (
                  <p>Choose another clock in the list to compare.</p>
                )}
                <div
                  className={
                    pinned && current && current !== pinned ? "pair" : ""
                  }
                >
                  {pinned && (
                    <Card
                      clock={pinned}
                      links={links?.filter((l) => l.clock === pinned.name)}
                    />
                  )}
                  {current && current !== pinned && (
                    <Card
                      clock={current}
                      links={links?.filter((l) => l.clock === current.name)}
                    />
                  )}
                </div>
                <p className="explain">
                  These catalog entries describe models. Their citations and
                  applicability need review. No biological ages are calculated
                  here.
                </p>
                <details>
                  <summary>
                    <Database /> Source snapshot
                  </summary>
                  <p>
                    Local LongevityClaw files ·{" "}
                    {new Date(data.loaded).toLocaleDateString()}
                  </p>
                  <code>{data.snapshot}</code>
                  {Object.entries(data.files).map(([k, v]) => (
                    <p key={k}>
                      {k}
                      <br />
                      <code>{v}</code>
                    </p>
                  ))}
                  <a href="/api/v1/clocks" target="_blank" rel="noreferrer">
                    Local JSON <ArrowUpRight />
                  </a>
                </details>
              </section>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
