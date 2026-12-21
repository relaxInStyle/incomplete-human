import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Atom,
  Search,
  ChevronRight,
  Focus,
  Plus,
  Minus,
  RotateCcw,
  ExternalLink,
  BookOpen,
  Layers,
  Box,
  Braces,
  Scan,
  Orbit,
  CircleHelp,
  ArrowUpRight,
  History,
  Eye,
  EyeOff,
} from "lucide-react";
import { scene, palette, type Part } from "./scene";
import "./style.css";
import { Clocks } from "./Clocks";
import { Genome } from "./Genome";
import { Histones } from "./histones/Histones";
import { Access } from "./Access";
import { Workspace } from "./Workspace";
import { Epigenetics } from "./epigenetics/Explorer";
import { functions } from "./functions";

type Entity = {
  id: string;
  label: string;
  kind: string;
  scene: Part;
  accession: string;
  description: string;
};
type Evidence = {
  statement: string;
  revision: number;
  record: string;
  source: string;
  release: string;
  limitation: string;
  locator: string;
  flagged: boolean;
  checksum: string;
  status: string;
};
type Question = {
  question: string;
  scope: string;
  resolution: string;
  id: string;
};
type Detail = Entity & {
  history: Evidence[];
  questions: Question[];
  reference: {
    provider: string;
    checked: string;
    version: string;
    scope: string;
  } | null;
};
async function api<T>(path: string): Promise<T> {
  const res = await fetch("/api/v1/" + path);
  if (!res.ok) throw Error("Catalog unavailable");
  return res.json();
}
const order: Part[] = ["dermis", "cell", "cyto", "nucleus", "mito"];
function App() {
  const [entries, setEntries] = useState<Entity[]>([]),
    [part, pick] = useState<Part>(
      () => order.find((p) => location.hash === "#" + p) ?? "cell",
    ),
    [query, search] = useState("");
  const [hidden, hide] = useState<Part[]>([]);
  const [inside, enter] = useState(false);
  const [detail, show] = useState<Detail>(),
    [solo, isolate] = useState(false),
    [revision, revise] = useState(0);
  const [error, fail] = useState(false),
    [fallback, no3d] = useState(false),
    [raw, toggle] = useState(false);
  const host = useRef<HTMLDivElement>(null),
    view = useRef<ReturnType<typeof scene> | null>(null);
  const current = entries.find((x) => x.scene === part);
  const lesson = functions[part];
  const evidence = detail?.history[revision];
  function select(p: Part) {
    enter(false);
    hide((old) => old.filter((x) => x !== p));
    if (location.hash !== "#" + p) history.pushState(null, "", "#" + p);
    pick(p);
    revise(0);
    toggle(false);
  }
  useEffect(() => {
    function navigate() {
      enter(false);
      pick(order.find((p) => location.hash === "#" + p) ?? "cell");
      revise(0);
      toggle(false);
      search("");
    }
    window.addEventListener("popstate", navigate);
    return () => window.removeEventListener("popstate", navigate);
  }, []);
  useEffect(() => {
    api<{ items: Entity[] }>("entities")
      .then((page) =>
        setEntries(
          page.items.sort(
            (a, b) => order.indexOf(a.scene) - order.indexOf(b.scene),
          ),
        ),
      )
      .catch(() => fail(true));
    try {
      view.current = scene(host.current!, select);
    } catch {
      no3d(true);
    }
    return () => view.current?.dispose();
  }, []);
  useEffect(() => {
    view.current?.update(part, solo, hidden);
  }, [part, solo, hidden]);
  useEffect(() => {
    view.current?.interior(inside);
  }, [inside]);
  useEffect(() => {
    if (!current) return;
    let active = true;
    show(undefined);
    api<Detail>("entities/" + current.id)
      .then((d) => {
        if (active) show(d);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [current]);
  const filtered = entries.filter((e) =>
    (e.label + " " + e.accession + " " + e.kind)
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const tool = (label: string, icon: React.ReactNode, run: () => void) => (
    <button aria-label={label} title={label} onClick={run}>
      {icon}
    </button>
  );
  return (
    <>
      <header className="home-nav">
        <div className="brand">
          <Atom size={31} />
          The Incomplete Human Project
        </div>
        <span className="active">
          <Orbit /> Explorer
        </span>
        <a href="/?projects">Projects</a>
        <a href="/?genome">Genome</a>
        <a href="/?epigenetics">Epigenetics</a>
        <a href="/?clocks">Clocks</a>
        <a href="/docs" target="_blank" rel="noreferrer">
          <Braces /> API <ArrowUpRight size={14} />
        </a>
      </header>
      {error && (
        <div role="alert">
          Catalog unavailable.{" "}
          <button onClick={() => location.reload()}>Retry</button>
        </div>
      )}
      <main>
        <aside>
          <h2>
            <Layers /> Structures
          </h2>
          <label>
            <Search />
            <input
              placeholder="Search by name or ID"
              aria-label="Search structures"
              value={query}
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && filtered[0]) select(filtered[0].scene);
                if (e.key === "Escape") search("");
              }}
            />
          </label>
          <section className="list">
            <small>Dermis · tissue and cell</small>
            {filtered.map((e) => (
              <div className="layer" key={e.id}>
                <button
                  className={"item " + e.scene}
                  aria-pressed={part === e.scene}
                  onClick={() => select(e.scene)}
                >
                  <i style={{ background: palette[e.scene] }} />
                  {e.label}
                </button>
                {!fallback && !solo && !inside && (
                  <button
                    className="eye"
                    aria-label={
                      (hidden.includes(e.scene) ? "Show " : "Hide ") + e.label
                    }
                    onClick={() =>
                      hide((old) =>
                        old.includes(e.scene)
                          ? old.filter((x) => x !== e.scene)
                          : [...old, e.scene],
                      )
                    }
                  >
                    {hidden.includes(e.scene) ? <EyeOff /> : <Eye />}
                  </button>
                )}
              </div>
            ))}
            {!filtered.length && (
              <p>{query ? "No matching structure." : "Loading catalog…"}</p>
            )}
          </section>
          <button
            className="question"
            onClick={() => {
              select("cell");
              search("");
              requestAnimationFrame(() =>
                document
                  .getElementById("inspector")
                  ?.scrollIntoView({ block: "nearest" }),
              );
            }}
          >
            <span>
              <CircleHelp /> Open question
            </span>
            How does gene expression vary with donor age?
            <b>
              IHP-Q001 <ChevronRight />
            </b>
          </button>
        </aside>
        <section className="viewport">
          <div ref={host} className="canvas" />
          <div className="crumb">
            Skin <ChevronRight /> Dermis{" "}
            {part !== "dermis" && (
              <>
                <ChevronRight /> {current?.label}
              </>
            )}
          </div>
          <div className="badge">
            <Box /> Illustrative 3D · not to scale
          </div>
          {fallback ? (
            <div className="fallback">
              3D unavailable. Explore the same records using Structures.
            </div>
          ) : (
            <>
              {part === "nucleus" && (
                <button
                  className="insideToggle"
                  aria-pressed={inside}
                  onClick={() => enter(!inside)}
                >
                  {inside ? "Return to cell" : "Look inside nucleus"}
                </button>
              )}
              <div className="tools">
                {tool("Zoom in", <Plus />, () => view.current?.zoom(0.8))}
                {tool("Zoom out", <Minus />, () => view.current?.zoom(1.25))}
                {tool("Reset view", <RotateCcw />, () => view.current?.reset())}
              </div>
              <div className="bottom">
                <div>
                  <small>
                    {!solo && hidden.includes(part)
                      ? "Hidden structure"
                      : "Selected structure"}
                  </small>
                  <h1>{current?.label}</h1>
                </div>
                {inside ? (
                  <a className="insideLink" href="/?genome#COL1A1">
                    Genome <ChevronRight />
                  </a>
                ) : (
                  <button
                    className="isolate"
                    aria-pressed={solo}
                    onClick={() => {
                      if (solo) hide([]);
                      isolate(!solo);
                    }}
                  >
                    <Focus />
                    {solo ? "Show all" : "Isolate"}
                  </button>
                )}
              </div>
              <div className="hint">
                <Scan />{" "}
                {inside
                  ? "Chromatin strands · Gold nucleolus · Schematic"
                  : "Drag to rotate · Scroll to zoom · Click to inspect"}
              </div>
            </>
          )}
        </section>
        <article id="inspector" aria-live="polite">
          <h2>
            <BookOpen /> Function & evidence
          </h2>
          {detail && detail.id === current?.id && (
            <>
              <small>{detail.kind}</small>
              <h1>{detail.label}</h1>
              <a
                href={
                  "https://purl.obolibrary.org/obo/" +
                  detail.accession.replace(":", "_")
                }
                target="_blank"
                rel="noreferrer"
              >
                {detail.accession} <ExternalLink size={13} />
              </a>
              {inside && (
                <section className="innerLesson">
                  <h3>Inside the nucleus</h3>
                  <p>
                    The colored threads represent chromatin. The gold nucleolus
                    helps assemble ribosomes. Rings represent pores in the
                    nuclear envelope. The drawing does not map the position or
                    number of chromosomes.
                  </p>
                  <a
                    href="https://www.genome.gov/genetics-glossary/Nucleolus"
                    target="_blank"
                    rel="noreferrer"
                  >
                    NHGRI · Nucleolus <ExternalLink />
                  </a>
                </section>
              )}
              <h3>{lesson.title}</h3>
              {part === "nucleus" && (
                <a className="deeper" href="/?access">
                  Chromatin accessibility <ChevronRight />
                </a>
              )}
              {part === "nucleus" && (
                <a className="deeper" href="/?histones">
                  Explore histone H3 & TET <ChevronRight />
                </a>
              )}
              <p>{lesson.role}</p>
              <details className="reference">
                <summary>How it works</summary>
                <p>{lesson.mechanism}</p>
              </details>
              <a href={lesson.source} target="_blank" rel="noreferrer">
                {lesson.label}
                <ExternalLink />
              </a>
              <a className="deeper" href={"/?genome#" + lesson.gene}>
                {lesson.next}
                <ChevronRight />
              </a>
              <p>{detail.description}</p>
              {detail.reference && (
                <details className="reference">
                  <summary>Identifier source</summary>
                  <p>
                    {detail.reference.provider} · checked{" "}
                    {detail.reference.checked}
                  </p>
                  <code>{detail.reference.version}</code>
                  <p>{detail.reference.scope}</p>
                </details>
              )}
              <hr />
              <div className="tabs">
                <button aria-pressed={!raw} onClick={() => toggle(false)}>
                  Source
                </button>
                <button aria-pressed={raw} onClick={() => toggle(true)}>
                  Raw record
                </button>
              </div>
              {evidence ? (
                <>
                  <strong>{evidence.status} · test only</strong>
                  {detail.history.length > 1 && (
                    <label className="version">
                      <History />
                      <select
                        aria-label="Revision"
                        value={revision}
                        onChange={(e) => revise(Number(e.target.value))}
                      >
                        {detail.history.map((h, i) => (
                          <option key={h.revision} value={i}>
                            Revision {h.revision} · {i ? "Earlier" : "Current"}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {evidence.flagged && (
                    <p className="warn">
                      Superseded or affected by a correction
                    </p>
                  )}
                  {raw ? (
                    <pre>{JSON.stringify(evidence, null, 2)}</pre>
                  ) : (
                    <>
                      {revision > 0 && <p>{evidence.statement}</p>}
                      <h3>{evidence.source}</h3>
                      <code>
                        {evidence.release}
                        <br />
                        {evidence.locator}
                      </code>
                      <h3>Limitations</h3>
                      <p>{evidence.limitation}</p>
                      <a
                        href={"/api/v1/evidence/" + evidence.record}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Inspect evidence JSON <ArrowUpRight />
                      </a>
                    </>
                  )}
                </>
              ) : (
                <p>No public evidence available.</p>
              )}
              <hr />
              <small>Knowledge gaps</small>
              {detail.questions.length ? (
                detail.questions.map((q) => (
                  <details key={q.id} open>
                    <summary>{q.question}</summary>
                    <code>{q.scope}</code>
                    <p>{q.resolution}</p>
                  </details>
                ))
              ) : (
                <p>No questions cataloged here. Coverage is unassessed.</p>
              )}
            </>
          )}
        </article>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  new URLSearchParams(location.search).has("projects") ? (
    <Workspace />
  ) : new URLSearchParams(location.search).has("access") ? (
    <Access />
  ) : new URLSearchParams(location.search).has("histones") ? (
    <Histones />
  ) : new URLSearchParams(location.search).has("epigenetics") ? (
    <Epigenetics />
  ) : new URLSearchParams(location.search).has("clocks") ? (
    <Clocks />
  ) : new URLSearchParams(location.search).has("genome") ? (
    <Genome />
  ) : (
    <App />
  ),
);
