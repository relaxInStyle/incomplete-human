import { useEffect, useState } from "react";
import {
  Atom,
  ArrowUpRight,
  Dna,
  Search,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useLinks } from "./links";
import "./genome.css";

type Gene = {
  symbol: string;
  chrom: string;
  title: string;
  start: number;
  end: number;
  strand: number;
  sequence: string;
  id: string;
  version: number;
};
type Band = [number, number, string, string];
type Reference = {
  release: number;
  genes: Gene[];
  bands: Record<string, Band[]>;
};
const stains: Record<string, string> = {
  gneg: "#c3e2ed",
  gpos25: "#91bacb",
  gpos50: "#6294ae",
  gpos75: "#416981",
  gpos100: "#274961",
  acen: "#f2a675",
  gvar: "#ae94c7",
  stalk: "#7492a3",
};
const bases: Record<string, string> = {
  A: "#6ce6c9",
  T: "#f4a882",
  G: "#be9cff",
  C: "#70c5ff",
  N: "#cccccc",
};
const partners: Record<string, string> = {
  A: "T",
  T: "A",
  G: "C",
  C: "G",
  N: "N",
};
const number = (n: number) => n.toLocaleString("en-US");
function Strip({
  bands,
  selected = false,
}: {
  bands: Band[];
  selected?: boolean;
}) {
  const size = bands.at(-1)![1];
  return (
    <div className={"chromstrip " + (selected ? "lit" : "")}>
      {bands.map(([a, b, name, stain]) => (
        <span
          key={a}
          title={name + " · " + number(a + 1) + "–" + number(b)}
          style={{
            width: (100 * (b - a)) / size + "%",
            background: stains[stain],
          }}
        />
      ))}
    </div>
  );
}
function Sequence({ gene: g }: { gene: Gene }) {
  const [pos, move] = useState(0);
  const start = Math.min(40, Math.max(0, pos - 9));
  const letters = g.sequence.slice(start, start + 20).split("");
  const y = (i: number) => Math.cos(((start + i) * 2 * Math.PI) / 10.5);
  const x = (i: number) => 23 + 31 * i;
  const base = g.sequence[pos];
  return (
    <section className="genbox dna">
      <div className="sectiontitle">
        <h2>
          <Dna /> DNA sequence
        </h2>
        <small>Reference + strand</small>
      </div>
      <p>
        These are the first 60 bases from the lower genomic coordinate of{" "}
        {g.symbol}.
        {g.strand < 0 ? " The gene runs in the opposite direction." : ""} Select
        a base to find its partner.
      </p>
      <svg
        viewBox="0 0 635 150"
        role="img"
        aria-label="Schematic double helix showing twenty complementary base pairs"
      >
        {letters.map((b, i) => (
          <line
            key={i}
            x1={x(i)}
            x2={x(i)}
            y1={75 + 48 * y(i)}
            y2={75 - 48 * y(i)}
            stroke={pos === i + start ? "white" : "#4b7484"}
            strokeWidth={pos === i + start ? 5 : 2}
          />
        ))}
        {[1, -1].map((sign) => (
          <g key={sign}>
            <polyline
              points={Array.from(
                { length: 191 },
                (_, j) => x(j / 10) + "," + (75 + sign * 48 * y(j / 10)),
              ).join(" ")}
              fill="none"
              stroke={sign > 0 ? "#64cbbb" : "#a295da"}
              strokeWidth="4"
            />
            {letters.map((b, i) => (
              <circle
                key={i}
                cx={x(i)}
                cy={75 + sign * 48 * y(i)}
                r={i + start === pos ? 10 : 6}
                fill={bases[sign > 0 ? b : partners[b]]}
                stroke={i + start === pos ? "white" : "#112338"}
                strokeWidth="2"
              />
            ))}
          </g>
        ))}
      </svg>
      <div className="bases">
        {g.sequence.split("").map((b, i) => (
          <button
            key={i}
            aria-label={b + " at " + (g.start + i)}
            style={{ color: bases[b] }}
            aria-pressed={pos === i}
            onClick={() => move(i)}
          >
            {b}
          </button>
        ))}
      </div>
      <div className="sectiontitle stepper">
        <button
          disabled={!pos}
          aria-label="Previous base"
          onClick={() => move(pos - 1)}
        >
          <ChevronLeft />
        </button>
        <span>
          Position {number(g.start + pos)} ·{" "}
          <b style={{ color: bases[base] }}>{base}</b> pairs with{" "}
          <b style={{ color: bases[partners[base]] }}>{partners[base]}</b>
        </span>
        <button
          disabled={pos === 59}
          aria-label="Next base"
          onClick={() => move(pos + 1)}
        >
          <ChevronRight />
        </button>
      </div>
      <p>
        Helix schematic · bases {start + 1}–{start + 20} of 60. This genomic
        window may include noncoding DNA. It does not show methylation or gene
        activity.
      </p>
      <a
        href="https://medlineplus.gov/genetics/understanding/basics/dna/"
        target="_blank"
        rel="noreferrer"
      >
        How DNA pairs work <ExternalLink />
      </a>
    </section>
  );
}
export function Genome() {
  const [data, set] = useState<Reference>(),
    [error, fail] = useState(false),
    [q, search] = useState(""),
    [symbol, choose] = useState(location.hash.slice(1) || "COL1A1");
  const links = useLinks();
  useEffect(() => {
    document.title = "Genome · The Incomplete Human Project";
    fetch("/api/v1/genome")
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then(set)
      .catch(() => fail(true));
    function back() {
      choose(location.hash.slice(1) || "COL1A1");
      search("");
    }
    window.addEventListener("hashchange", back);
    return () => window.removeEventListener("hashchange", back);
  }, []);
  const gene = data?.genes.find((g) => g.symbol === symbol);
  const matches =
    data?.genes.filter((g) =>
      (g.symbol + " " + g.title + " " + g.id + " chr" + g.chrom)
        .toLowerCase()
        .includes(q.toLowerCase().trim()),
    ) ?? [];
  const hits = links?.filter((l) => l.symbol === symbol);
  const mt = gene?.chrom === "MT";
  const bands = data && gene ? data.bands[gene.chrom] : undefined;
  const size = bands?.at(-1)?.[1] ?? 16569;
  const band = bands?.find(
    ([a, b]) => gene && gene.start > a && gene.start <= b,
  )?.[2];
  function select(s: string) {
    location.hash = s;
    choose(s);
    search("");
  }
  return (
    <div className="genome">
      <header>
        <div className="brand">
          <Atom />
          The Incomplete Human Project
        </div>
        <a href={mt ? "/#mito" : "/#nucleus"}>Cell explorer</a>
        <a href={"/?epigenetics&gene=" + encodeURIComponent(symbol)}>
          Epigenetics
        </a>
        <a href="/?clocks">Clocks</a>
      </header>
      <div className="genwrap">
        <small>
          Human · {mt ? "Mitochondrion" : "Fibroblast / Nucleus"} · GRCh38
        </small>
        <h1>Genome explorer</h1>
        {!data ? (
          <p>
            {error
              ? "Reference selection unavailable. Run the local genome importer."
              : "Loading reference…"}
          </p>
        ) : (
          <>
            <div className="genintro">
              <p>
                Follow a chromosome to a gene and its DNA. This teaching map
                shows {data.genes.length} selected genes from the human
                reference genome, independent of any individual.
              </p>
              <div className="lookup">
                <label>
                  <Search />
                  <input
                    aria-label="Find a gene"
                    value={q}
                    placeholder="Gene, chromosome or Ensembl ID"
                    onChange={(e) => search(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && matches[0])
                        select(matches[0].symbol);
                      if (e.key === "Escape") search("");
                    }}
                  />
                </label>
                {q && (
                  <div className="options">
                    {matches.map((g) => (
                      <button key={g.id} onClick={() => select(g.symbol)}>
                        {g.symbol} · {g.chrom}
                      </button>
                    ))}
                    {!matches.length && <p>No match in this selection.</p>}
                  </div>
                )}
              </div>
            </div>
            <div className="genlayout">
              <section className="genbox map">
                <h2>Chromosomes</h2>
                <p>Select a reference sequence. Bars show relative length.</p>
                {Object.entries(data.bands).map(([k, v]) => (
                  <button
                    key={k}
                    aria-label={"Chromosome " + k}
                    aria-pressed={gene?.chrom === k}
                    onClick={() =>
                      select(data.genes.find((g) => g.chrom === k)!.symbol)
                    }
                  >
                    <b>{k}</b>
                    <div
                      style={{ width: (82 * v.at(-1)![1]) / 248956422 + "%" }}
                    >
                      <Strip bands={v} selected={gene?.chrom === k} />
                    </div>
                  </button>
                ))}
                <button aria-pressed={mt} onClick={() => select("MT-CO1")}>
                  <b>MT</b>◯ Mitochondrial DNA
                </button>
                <p>
                  One bar per nuclear reference sequence, including X and Y.
                  This is not a person’s chromosome count. MT is circular and
                  shown separately.
                </p>
              </section>
              {gene ? (
                <>
                  <div className="middle">
                    <section className="genbox locus">
                      <div className="sectiontitle">
                        <h2>
                          {mt
                            ? "Mitochondrial DNA"
                            : "Chromosome " + gene.chrom}
                        </h2>
                        <small>{number(size)} bp</small>
                      </div>
                      <div className="focusbar">
                        {bands ? (
                          <Strip bands={bands} />
                        ) : (
                          <div className="mtbar" />
                        )}
                        <i
                          style={{
                            left: ((gene.start - 1) / size) * 100 + "%",
                          }}
                        />
                      </div>
                      <div className="genechips">
                        {data.genes
                          .filter((g) => g.chrom === gene.chrom)
                          .map((g) => (
                            <button
                              key={g.id}
                              aria-pressed={symbol === g.symbol}
                              onClick={() => select(g.symbol)}
                            >
                              {g.symbol}
                            </button>
                          ))}
                      </div>
                      <h1>{gene.symbol}</h1>
                      <p>{gene.title}</p>
                      <code>
                        {gene.chrom}
                        {band ?? ""} · {number(gene.start)}–{number(gene.end)} ·{" "}
                        {gene.strand === 1 ? "forward" : "reverse"} strand
                      </code>
                      <p>
                        Gene span {number(gene.end - gene.start + 1)} bp ·
                        1-based, inclusive. The marker locates the lower
                        coordinate.
                      </p>
                      <a
                        href={
                          "https://www.ensembl.org/Homo_sapiens/Gene/Summary?g=" +
                          gene.id
                        }
                        target="_blank"
                        rel="noreferrer"
                      >
                        {gene.id}.{gene.version} · Ensembl {data.release}
                        <ArrowUpRight />
                      </a>
                    </section>
                    <a
                      className="deeper"
                      href={"/?epigenetics&gene=" + encodeURIComponent(symbol)}
                    >
                      Inspect CpGs and RNA for {symbol}
                      <ChevronRight />
                    </a>
                    <Sequence key={symbol} gene={gene} />
                  </div>
                  <div className="rightgen">
                    <section className="genbox">
                      <h2>
                        {symbol === "COL1A1"
                          ? "From gene to skin"
                          : symbol === "ELOVL2"
                            ? "What an aging marker tells us"
                            : mt
                              ? "A second genome"
                              : "DNA inside the nucleus"}
                      </h2>
                      {symbol === "COL1A1" ? (
                        <>
                          <p>
                            COL1A1 encodes one chain of type I collagen. Two of
                            these chains join one chain encoded by COL1A2.
                            Together they help form strong fibers in the dermis.
                          </p>
                          <button
                            className="deeper"
                            onClick={() => select("COL1A2")}
                          >
                            Find COL1A2 on chromosome 7 <ChevronRight />
                          </button>
                          <a
                            href="https://medlineplus.gov/genetics/gene/col1a1/"
                            target="_blank"
                            rel="noreferrer"
                          >
                            MedlinePlus · COL1A1 <ExternalLink />
                          </a>
                        </>
                      ) : symbol === "ELOVL2" ? (
                        <>
                          <p>
                            In a study of 64 people, researchers found that
                            methylation near ELOVL2 tended to increase with age
                            in whole blood. Methylation is a chemical mark on
                            DNA. The letters in the sequence below the
                            chromosome do not show those marks.
                          </p>
                          <p>
                            Would the same pattern hold in dermal fibroblasts?
                            The blood study alone cannot answer that question or
                            establish that these changes drive aging.
                          </p>
                          <a
                            href="https://pubmed.ncbi.nlm.nih.gov/23061750/"
                            target="_blank"
                            rel="noreferrer"
                          >
                            Garagnani et al. · Whole blood <ExternalLink />
                          </a>
                        </>
                      ) : mt ? (
                        <>
                          <p>
                            Mitochondria carry small circular DNA molecules.
                            MT-CO1 provides instructions for a component of the
                            machinery that helps cells produce ATP.
                          </p>
                          <a
                            href="https://medlineplus.gov/genetics/chromosome/mitochondrial-dna/"
                            target="_blank"
                            rel="noreferrer"
                          >
                            MedlinePlus · mtDNA <ExternalLink />
                          </a>
                        </>
                      ) : (
                        <>
                          <p>
                            In the nucleus, DNA winds around proteins called
                            histones. This material, chromatin, folds into
                            chromosomes. The stripes on this map show
                            cytogenetic bands, not individual genes.
                          </p>
                          <a
                            href="https://medlineplus.gov/genetics/understanding/basics/chromosome/"
                            target="_blank"
                            rel="noreferrer"
                          >
                            MedlinePlus · Chromosomes <ExternalLink />
                          </a>
                        </>
                      )}
                      {symbol !== "MT-CO1" && (
                        <a href={"/?access#" + symbol}>
                          View {symbol} accessibility · hg19 <ArrowUpRight />
                        </a>
                      )}
                    </section>
                    <section className="genbox hitlist">
                      <h2>Clock annotations {hits && "· " + hits.length}</h2>
                      {/^TET[123]$/.test(symbol) && (
                        <a href={"/?histones#" + symbol}>
                          Explore {symbol} and DNA oxidation <ArrowUpRight />
                        </a>
                      )}
                      {symbol !== "ELOVL2" && (
                        <button
                          className="deeper"
                          onClick={() => select("ELOVL2")}
                        >
                          Explore an age marker · ELOVL2 <ChevronRight />
                        </button>
                      )}
                      <p>
                        {!hits
                          ? "Local clock links unavailable."
                          : !hits.length
                            ? "No exact source symbol match in this catalog."
                            : "These clock features carry the same gene symbol in LongevityClaw. A match does not show that the gene causes aging or that the clock works in dermal fibroblasts."}
                      </p>
                      {hits?.map((l) => (
                        <a
                          key={l.clock}
                          href={"/?clocks#" + encodeURIComponent(l.clock)}
                        >
                          <div>
                            {l.clock}
                            <code>
                              {l.modality.replace("_", " ")} ·{" "}
                              {l.features.slice(0, 2).join(", ")}
                              {l.features.length > 2
                                ? " +" + (l.features.length - 2)
                                : ""}
                            </code>
                          </div>
                          <ArrowUpRight />
                        </a>
                      ))}
                    </section>
                    <section className="genbox">
                      <h3>Reference sources</h3>
                      <p>
                        GRCh38 · Ensembl release {data.release}. The sequence is
                        a reference excerpt. The chromosome drawing uses UCSC
                        hg38 bands.
                      </p>
                      <a href="https://hgdownload.soe.ucsc.edu/goldenPath/hg38/database/cytoBandIdeo.txt.gz">
                        UCSC band table · gzip
                      </a>
                    </section>
                  </div>
                </>
              ) : (
                <p>Gene outside this selection. Choose a chromosome.</p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
