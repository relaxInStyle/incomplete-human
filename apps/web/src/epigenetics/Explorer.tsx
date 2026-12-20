import { useState, useEffect } from "react";
import {
  Atom,
  ArrowUpRight,
  ChevronRight,
  ChevronLeft,
  BookOpen,
  RotateCcw,
  Dna,
} from "lucide-react";
import { useLinks } from "../links";
import { lessons } from "./lessons";
import { Figure } from "./Figure";
import "./style.css";

type Gene = { symbol: string; chrom: string; start: number; sequence: string };
const numberAt = (position: number) => position.toLocaleString("en-US");
function locationState() {
  const [topic, stage] = location.hash.slice(1).split("/");
  return {
    index: Math.max(
      0,
      lessons.findIndex((l) => l.id === topic),
    ),
    step: Math.max(0, ["1", "2", "3"].indexOf(stage)),
  };
}
function Reference({ topic }: { topic: string }) {
  const [genes, set] = useState<Gene[]>([]),
    [gene, choose] = useState(
      () => new URLSearchParams(location.search).get("gene") || "ELOVL2",
    ),
    [error, fail] = useState(false);
  const links = useLinks();
  const [selected, inspect] = useState<number>();
  useEffect(() => {
    const sync = () => {
      const value =
        new URLSearchParams(location.search).get("gene") || "ELOVL2";
      if (genes.some((g) => g.symbol === value)) {
        choose(value);
        inspect(undefined);
      }
    };
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [genes]);
  const [tab, switchTab] = useState(
    topic === "rna" ? "transcriptomics" : "methylation",
  );
  useEffect(() => {
    switchTab(topic === "rna" ? "transcriptomics" : "methylation");
  }, [topic]);
  useEffect(() => {
    fetch("/api/v1/genome")
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((d) => {
        set(d.genes);
        if (!d.genes.some((g: Gene) => g.symbol === gene)) choose("ELOVL2");
      })
      .catch(() => fail(true));
  }, []);
  const g = genes.find((x) => x.symbol === gene);
  if (!g)
    return (
      <section className="epbox">
        {error
          ? "Reference excerpts unavailable. The illustrated lessons above still work."
          : "Loading reference excerpts…"}
      </section>
    );
  const sites = Array.from(g.sequence.matchAll(/CG/g), (m) => m.index!);
  const matches = links?.filter((l) => l.symbol === gene && l.modality === tab);
  function change(value: string) {
    choose(value);
    inspect(undefined);
    const next = new URL(location.href);
    next.searchParams.set("gene", value);
    history.replaceState(null, "", next);
  }
  return (
    <section className="epbox epdata">
      <div className="ephead">
        <h2>
          <Dna /> Inspect a reference gene
        </h2>
        <select
          aria-label="Reference gene"
          value={gene}
          onChange={(e) => change(e.target.value)}
        >
          {genes.map((x) => (
            <option key={x.symbol}>{x.symbol}</option>
          ))}
        </select>
      </div>
      <div className="epcols">
        <div>
          <small>
            GRCh38 · {g.chrom}:{g.start.toLocaleString("en-US")}–
            {(g.start + 59).toLocaleString("en-US")} · forward strand
          </small>
          <div
            className="epseq"
            aria-label="Reference bases with CpGs highlighted"
          >
            {g.sequence.split("").map((b, i) => {
              const site = sites.includes(i)
                ? i
                : sites.includes(i - 1)
                  ? i - 1
                  : undefined;
              return site === undefined ? (
                <span key={i} title={"Position " + (g.start + i)}>
                  {b}
                </span>
              ) : (
                <button
                  key={i}
                  className="cpg"
                  aria-label={b + " at " + (g.start + i) + " · inspect CpG"}
                  aria-pressed={selected === site}
                  onClick={() => inspect(site)}
                >
                  {b}
                </button>
              );
            })}
          </div>
          {selected !== undefined && (
            <div className="epreadout" role="status">
              C at {numberAt(g.start + selected)} → G at{" "}
              {numberAt(g.start + selected + 1)}
              <br />
              Methylation state · unknown
            </div>
          )}
          <p>
            <b>
              {sites.length} CpG {sites.length === 1 ? "site" : "sites"} in this
              60-base excerpt.
            </b>{" "}
            {sites.length
              ? "Select a highlighted pair to inspect its coordinates."
              : "Other parts of the gene can contain CpGs."}{" "}
            No sample methylation or RNA measurements are loaded.
          </p>
          <a href={"/?genome#" + gene}>
            Open {gene} in the genome <ArrowUpRight />
          </a>
        </div>
        <div>
          <small>Local clock annotations</small>
          <div className="eptabs">
            {["methylation", "transcriptomics"].map((t) => (
              <button
                key={t}
                aria-pressed={tab === t}
                onClick={() => switchTab(t)}
              >
                {t === "methylation" ? "DNA methylation" : "RNA expression"}
              </button>
            ))}
          </div>
          <p>
            {matches
              ? matches.length + " clocks with this gene symbol."
              : "Clock links unavailable."}{" "}
            The source annotations apply to the gene symbol. No probe has been
            mapped to the excerpt shown here.
          </p>
          <div className="epmatches">
            {matches?.map((l) => (
              <a key={l.clock} href={"/?clocks#" + encodeURIComponent(l.clock)}>
                {l.clock}
                <ArrowUpRight />
              </a>
            ))}
          </div>
        </div>
      </div>
      {gene === "ELOVL2" && (
        <div className="epstudy">
          <b>Why ELOVL2?</b> In a study of whole blood from 64 people,
          methylation near ELOVL2 was associated with age. Whether that pattern
          holds in dermal fibroblasts remains a separate question.{" "}
          <a
            href="https://pubmed.ncbi.nlm.nih.gov/23061750/"
            target="_blank"
            rel="noreferrer"
          >
            Read the study <ArrowUpRight />
          </a>
        </div>
      )}
    </section>
  );
}
export function Epigenetics() {
  const [{ index, step }, set] = useState(locationState);
  const topic = lessons[index],
    [title, text] = topic.steps[step];
  useEffect(() => {
    document.title = "Epigenetics · The Incomplete Human Project";
    function onHash() {
      set(locationState());
    }
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  function jump(i: number, n = 0) {
    location.hash = lessons[i].id + "/" + (n + 1);
    set({ index: i, step: n });
  }
  return (
    <div className="ep">
      <header>
        <div className="brand">
          <Atom />
          The Incomplete Human Project
        </div>
        <a href="/#nucleus">Cell explorer</a>
        <a href="/?genome">Genome</a>
        <a href="/?histones">Histones</a>
        <a href="/?clocks">Clocks</a>
      </header>
      <div className="epwrap">
        <small>Cell biology · Guided exploration</small>
        <h1>Epigenetics & RNA</h1>
        <p className="epintro">
          Explore how cells mark DNA, read genes and use inherited sequences of
          viral origin.
        </p>
        <nav className="eptop" aria-label="Explore topics">
          {lessons.map((l, i) => (
            <button
              key={l.id}
              aria-pressed={index === i}
              onClick={() => jump(i)}
            >
              <span>0{i + 1}</span>
              {l.label}
            </button>
          ))}
        </nav>
        <div className="eplayout">
          <section className="epbox epfigure">
            <div className="ephead">
              <h2>{topic.title}</h2>
              <small>Illustration</small>
            </div>
            <p>{topic.intro}</p>
            <div className="epart">
              <Figure
                topic={topic.id}
                step={step}
                title={title + " · " + text}
              />
            </div>
            <div className="epsteps">
              {topic.steps.map(([label], i) => (
                <button
                  key={label}
                  aria-pressed={step === i}
                  onClick={() => jump(index, i)}
                >
                  {i + 1}. {label}
                </button>
              ))}
            </div>
          </section>
          <section className="epbox epnotes" aria-live="polite">
            <small>Concept {step + 1} of 3</small>
            <h2>{title}</h2>
            <p>{text}</p>
            {topic.id === "demethylation" && (
              <a href="/?histones#TET1">
                Compare TET1, TET2 and TET3 <ChevronRight />
              </a>
            )}
            {topic.id === "methylation" && (
              <a href="/?histones">
                Explore H3K4, H3K9 and H3K27 <ChevronRight />
              </a>
            )}
            <div className="epnote">
              <b>What can we conclude?</b>
              <p>{topic.note}</p>
            </div>
            <h3>
              <BookOpen /> Sources
            </h3>
            {topic.sources.map(([label, href]) => (
              <a key={href} href={href} target="_blank" rel="noreferrer">
                {label}
                <ArrowUpRight />
              </a>
            ))}
            <div className="epfoot">
              <button
                disabled={!index && !step}
                aria-label="Previous concept"
                onClick={() =>
                  step ? jump(index, step - 1) : jump(index - 1, 2)
                }
              >
                <ChevronLeft />
              </button>
              {step === 2 && index === 3 ? (
                <button onClick={() => jump(0)}>
                  Start again <RotateCcw />
                </button>
              ) : (
                <button
                  onClick={() =>
                    step === 2 ? jump(index + 1) : jump(index, step + 1)
                  }
                >
                  {step === 2 ? lessons[index + 1].label : "Next concept"}
                  <ChevronRight />
                </button>
              )}
            </div>
          </section>
        </div>
        {topic.id === "rna" && (
          <section className="epbox rnamark">
            <h2>RNA can carry methyl marks too</h2>
            <p>
              One common RNA mark is m⁶A, a methyl group on adenosine. It can
              affect how a message is processed, how long it lasts and how
              efficiently it is translated. DNA methylation, RNA methylation and
              the amount of RNA are three separate measurements.
            </p>
            <a
              href="https://pmc.ncbi.nlm.nih.gov/articles/PMC9208771/"
              target="_blank"
              rel="noreferrer"
            >
              Review · RNA modification and transcription <ArrowUpRight />
            </a>
          </section>
        )}
        {topic.id === "viruses" ? (
          <section className="epbox epstudy">
            <h2>Where the evidence stops</h2>
            <p>
              The placental example connects three measurements. The local aging
              clocks do not test this placental finding. To explore a separate
              example of methylation and age, return to the human reference
              view.
            </p>
            <button onClick={() => jump(0)}>
              Explore DNA marks <ChevronRight />
            </button>
          </section>
        ) : (
          <Reference topic={topic.id} />
        )}
      </div>
    </div>
  );
}
