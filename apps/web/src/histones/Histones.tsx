import { useState, useEffect } from "react";
import { Atom, ArrowUpRight, ChevronRight } from "lucide-react";
import { marks, tail, tets } from "./content";
import { Structure } from "./Structure";
import { useLinks } from "../links";
import "./histones.css";

type Clock = { name: string; modality: string; description: string };
const sites = [4, 9, 27];
function selected() {
  const key = location.hash.slice(1);
  return marks.some((m) => m.code === key) || tets.some((t) => t.name === key)
    ? key
    : "H3K4me3";
}
function Tet({ name }: { name: string }) {
  const links = useLinks();
  const tet = tets.find((t) => t.name === name)!;
  const hits = links?.filter((l) => l.symbol === name);
  return (
    <>
      <div className="htabs">
        {tets.map((t) => (
          <a
            href={"#" + t.name}
            aria-current={name === t.name ? "page" : undefined}
            key={t.name}
          >
            {t.name}
          </a>
        ))}
      </div>
      <div className="hgrid">
        <section className="hbox">
          <small>DNA · cytosine oxidation</small>
          <h2>Three enzymes, one shared reaction</h2>
          <p>
            TET1, TET2 and TET3 can each oxidize methylated cytosine in DNA.
            They are not three consecutive steps. Their activity depends on the
            cell, the form of the protein and where it is recruited.
          </p>
          <div className="hpath">
            {[
              ["5mC", "Methyl"],
              ["5hmC", "Hydroxymethyl"],
              ["5fC", "Formyl"],
              ["5caC", "Carboxyl"],
            ].map(([b, label], i) => (
              <div key={b}>
                <b>{b}</b>
                <span>{label}</span>
                {i < 3 && <ChevronRight />}
              </div>
            ))}
          </div>
          <p>
            These are possible successive forms of cytosine. 5hmC can persist.
            In one active demethylation route, TDG removes 5fC or 5caC and DNA
            repair restores unmodified cytosine.
          </p>
          <a href="/?epigenetics#demethylation/2">
            Follow demethylation <ArrowUpRight />
          </a>
          <hr />
          <h3>Which molecule carries the mark?</h3>
          <p>
            <b>DNA</b> · TET enzymes act on modified cytosines.{" "}
            <b>Histone H3</b> · lysine demethylases can remove methyl groups
            from specific lysines. A TET enzyme does not directly erase
            H3K27me3.
          </p>
          <a
            href="https://www.nature.com/articles/emm201757"
            target="_blank"
            rel="noreferrer"
          >
            Histone lysine demethylases ↗
          </a>
        </section>
        <section className="hbox" aria-live="polite">
          <small>Gene · chromosome {tet.chr}</small>
          <h2>{name}</h2>
          <p>{tet.feature}</p>
          <p>
            A CXXC domain is a part of a protein that can help it bind DNA.
            Finding a gene in a reference genome does not tell us which protein
            form is present.
          </p>
          <a className="hcta" href={"/?genome#" + name}>
            Locate {name} in the genome <ChevronRight />
          </a>
          <h3>Clock annotations {hits && "· " + hits.length}</h3>
          <p>
            These are gene-symbol matches. They do not measure TET enzyme
            activity.
          </p>
          {hits?.map((hit) => (
            <a
              className="hclock"
              key={hit.clock}
              href={"/?clocks#" + encodeURIComponent(hit.clock)}
            >
              {hit.clock} · {hit.modality} ↗
            </a>
          ))}
          {!hits && <p>Local annotation links unavailable.</p>}
          <hr />
          <a
            href="https://pmc.ncbi.nlm.nih.gov/articles/PMC9756640/"
            target="_blank"
            rel="noreferrer"
          >
            Review · TET proteins and isoforms ↗
          </a>
          <a
            href="https://www.nature.com/articles/nrg.2017.33"
            target="_blank"
            rel="noreferrer"
          >
            Review · TET-mediated demethylation ↗
          </a>
        </section>
      </div>
    </>
  );
}
export function Histones() {
  const [key, change] = useState(selected);
  const [clocks, set] = useState<Clock[]>([]);
  useEffect(() => {
    document.title = "Histones & TET · The Incomplete Human Project";
    function sync() {
      change(selected());
    }
    window.addEventListener("hashchange", sync);
    fetch("/api/v1/clocks", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => set(d?.entries ?? []))
      .catch(() => set([]));
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const mark = marks.find((m) => m.code === key);
  const clock = clocks.find(
    (c) => c.modality === "histone_mark" && c.description.split(" ")[0] === key,
  );
  const selectSite = (site: number) => {
    location.hash = marks.find(
      (m) => m.site === site && m.code.endsWith("me3"),
    )!.code;
  };
  return (
    <div className="hist">
      <header>
        <div className="brand">
          <Atom />
          The Incomplete Human Project
        </div>
        <a href="/#nucleus">Nucleus</a>
        <a href="/?epigenetics">Epigenetics</a>
        <a href="/?genome">Genome</a>
        <a href="/?clocks">Clocks</a>
      </header>
      <div className="hwrap">
        <small>Human · Chromatin</small>
        <div className="hrow htitle">
          <h1>Histones & TET enzymes</h1>
          <nav className="htabs">
            <a href={mark ? "/?access" : "/?access#" + key}>
              Chromatin accessibility
            </a>
            <a href="#H3K4me3" aria-current={mark ? "page" : undefined}>
              Histone H3
            </a>
            <a href="#TET1" aria-current={!mark ? "page" : undefined}>
              TET family
            </a>
          </nav>
        </div>
        {!mark ? (
          <Tet name={key} />
        ) : (
          <>
            <p className="hintro">
              DNA wraps around a core of eight histone proteins. Each of the two
              H3 copies has a flexible tail where different chemical marks can
              accumulate.
            </p>
            <div className="hgrid">
              <Structure />
              <section className="hbox" aria-live="polite">
                <small>Histone H3 · Choose a lysine</small>
                <div className="htabs hsites">
                  {sites.map((s) => (
                    <button
                      key={s}
                      onClick={() => selectSite(s)}
                      aria-pressed={s === mark.site}
                    >
                      H3K{s}
                    </button>
                  ))}
                </div>
                <div className="htabs">
                  {marks
                    .filter((m) => m.site === mark.site)
                    .map((m) => (
                      <a
                        key={m.code}
                        href={"#" + m.code}
                        aria-current={key === m.code ? "page" : undefined}
                      >
                        {m.code}
                      </a>
                    ))}
                </div>
                <h2>{key}</h2>
                <small>
                  {mark.chem} · {mark.area}
                </small>
                <p>{mark.text}</p>
                {clock ? (
                  <a
                    className="hcta"
                    href={"/?clocks#" + encodeURIComponent(clock.name)}
                  >
                    View the {key} clock <ChevronRight />
                  </a>
                ) : (
                  <p>Matching local clock unavailable.</p>
                )}
                <p className="hmuted">
                  A matching clock name identifies the mark it references. No
                  histone measurements are loaded for this fibroblast.
                </p>
                <a
                  href="https://www.genome.gov/sites/default/files/Multimedia/Slides/ENCODE2015-ResearchAppsUsers/25_Learning_Chromatin_States_Pinello.pdf"
                  target="_blank"
                  rel="noreferrer"
                >
                  ENCODE · Chromatin states ↗
                </a>
                <a
                  href={
                    key === "H3K4me3"
                      ? "https://pmc.ncbi.nlm.nih.gov/articles/PMC4693513/"
                      : key.endsWith("me3")
                        ? "https://pmc.ncbi.nlm.nih.gov/articles/PMC4187721/"
                        : key === "H3K9ac"
                          ? "https://www.abcam.com/en-us/technical-resources/guides/epigenetics-guide/histone-modifications"
                          : "https://pubmed.ncbi.nlm.nih.gov/21106759/"
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  Read about {key} ↗
                </a>
              </section>
            </div>
            <section className="hbox htail">
              <div className="hrow">
                <h2>H3.1 tail · first 30 amino acids</h2>
                <small>Sequence map · not spatial</small>
              </div>
              <div className="hseq">
                {[...tail].map((aa, i) =>
                  sites.includes(i + 1) ? (
                    <button
                      key={i}
                      aria-label={"Lysine " + (i + 1)}
                      aria-pressed={i + 1 === mark.site}
                      onClick={() => selectSite(i + 1)}
                    >
                      {aa}
                      <span>{i + 1}</span>
                    </button>
                  ) : (
                    <div key={i}>
                      {aa}
                      <span>{i + 1}</span>
                    </div>
                  ),
                )}
              </div>
              <p>
                <b>K means lysine.</b> Numbers count amino acids from the mature
                H3 amino terminus, not DNA bases. The three highlighted
                positions are unresolved in both H3 chains of 3AFA, so the 3D
                model leaves them out.
              </p>
              <a
                href="https://www.uniprot.org/uniprotkb/P68431/entry"
                target="_blank"
                rel="noreferrer"
              >
                UniProt · Human H3.1 ↗
              </a>
            </section>
            <section className="hbox">
              <h2>Why the same mark can mean different things</h2>
              <p>
                Compare H3K4me3 with H3K27me3. Both carry three methyl groups,
                yet their typical associations differ. Some developmental
                promoters carry both marks across a region. That does not prove
                both are on the same protein molecule.
              </p>
              <p>
                At a single lysine on one H3 molecule, acetylation and
                trimethylation are mutually exclusive. A tissue sample can still
                contain both marks on different molecules.
              </p>
              <a href="#TET1">
                Compare histone marks with DNA oxidation <ChevronRight />
              </a>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
