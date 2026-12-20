import { useState, useEffect } from "react";
import { Atom } from "lucide-react";
import "./access.css";
type Source = { url: string; sha256: string };
type Data = {
  reference: Source;
  tracks: (Source & { label: string })[];
  genes: Record<
    string,
    {
      chr: string;
      start: number;
      strand: string;
      tx: string;
      tracks: [number, number][][];
    }
  >;
};
const fmt = (n: number) => n.toLocaleString("en-US");
function Browser({ data }: { data: Data }) {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const change = () => setHash(location.hash);
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  const [gene, w, offset] = hash.slice(1).split("/");
  const symbol = Object.hasOwn(data.genes, gene) ? gene : "COL1A1";
  const g = data.genes[symbol];
  const span = [500, 2000, 5000, 10000].includes(+w) ? +w : 5000;
  const shift = Math.min(
    10000 - span,
    Math.max(span - 10000, Number.isSafeInteger(+offset) ? +offset : 0),
  );
  const lo = g.start + shift - span,
    hi = lo + 2 * span + 1;
  const [filter, setFilter] = useState("All");
  const [picked, pick] = useState<{
    hash: string;
    i: number;
    a: number;
    b: number;
  }>();
  const rows = g.tracks
    .map((peaks, i) => ({
      i,
      label: data.tracks[i].label,
      peaks: peaks.filter(([a, b]) => a < hi && b > lo),
    }))
    .filter(
      ({ i }) =>
        filter === "All" ||
        (filter === "DNase"
          ? i < 4
          : filter === "NHDF-Ad"
            ? i < 2 || i >= 4
            : i >= 4),
    );
  const selected =
    picked?.hash === hash && rows.some((r) => r.i === picked.i) ? picked : null;
  const pos = (x: number) => (100 * (x - lo)) / (hi - lo) + "%";
  const nav = (size: number, d: number) => {
    location.hash =
      symbol +
      "/" +
      size +
      "/" +
      Math.max(size - 10000, Math.min(10000 - size, d));
  };
  const region = g.chr + ":" + (lo + 1) + "-" + hi;
  const bed = rows
    .flatMap((r) =>
      r.peaks.map(([a, b]) =>
        [g.chr, a, b, r.label.replace(/ · /g, "_")].join("\t"),
      ),
    )
    .join("\n");
  const matches = (a: number, b: number) =>
    rows
      .filter((r) => r.peaks.some(([x, y]) => x < b && y > a))
      .map((r) => r.label)
      .join(", ") || "None";
  if (gene && gene !== symbol)
    return (
      <p role="status">
        No local tracks for this gene. <a href="#COL1A1">View COL1A1</a>
      </p>
    );
  return (
    <>
      <div className="hrow">
        <label>
          Gene{" "}
          <select
            value={symbol}
            onChange={(e) => (location.hash = e.target.value)}
          >
            {Object.keys(data.genes).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <div className="htabs">
          {["All", "DNase", "NHDF-Ad", "Histones"].map((f) => (
            <button
              key={f}
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
      </div>
      <section className="hbox">
        <div className="hrow">
          <div>
            <small>hg19 · {region}</small>
            <h2>
              {symbol} · {g.strand === "+" ? "→" : "←"} {g.tx}
            </h2>
          </div>
          <div className="htabs">
            <button
              aria-label="Pan left"
              disabled={shift - span <= -10000}
              onClick={() => nav(span, shift - span)}
            >
              ←
            </button>
            {[500, 2000, 5000, 10000].map((s) => (
              <button
                key={s}
                aria-pressed={span === s}
                onClick={() => nav(s, shift)}
              >
                ±{s / 1000} kb
              </button>
            ))}
            <button
              aria-label="Pan right"
              disabled={shift + span >= 10000}
              onClick={() => nav(span, shift + span)}
            >
              →
            </button>
            <button onClick={() => nav(span, 0)}>Center on start</button>
          </div>
        </div>
        <p>
          Each block is a called peak. Select one to inspect its coordinates and
          overlaps. The gold line marks the transcript start. Arrows indicate
          peaks extending beyond this window.
        </p>
        <div className="aline">
          <small>Track · peaks</small>
          <div className="hrow">
            <small>{fmt(lo + 1)}</small>
            <small>{fmt(hi)}</small>
          </div>
        </div>
        {rows.map(({ label, i, peaks }) => (
          <div className="aline" key={label}>
            <div>
              {i >= 4 ? <a href={"/?histones#" + label}>{label}</a> : label} ·{" "}
              {peaks.length}
            </div>
            <div className="arail">
              {peaks.map(([a, b]) => (
                <button
                  key={a + "-" + b}
                  title={label + " " + (a + 1) + "–" + b}
                  aria-label={label + " peak " + (a + 1) + " to " + b}
                  aria-pressed={selected?.i === i && selected.a === a}
                  style={{
                    left: pos(Math.max(a, lo)),
                    width: pos(lo + Math.min(hi, b) - Math.max(lo, a)),
                    background:
                      i < 2 ? "#54ddc6" : i < 4 ? "#85bafa" : "#ba9dfc",
                  }}
                  onClick={() => pick({ hash, i, a, b })}
                >
                  {a < lo && <span>‹</span>}
                  {b > hi && <span style={{ right: 2 }}>›</span>}
                </button>
              ))}
              {lo <= g.start && hi > g.start && (
                <i style={{ left: pos(g.start) }} />
              )}
            </div>
          </div>
        ))}
        <p className="akey">
          Mint · adult dermal fibroblast DNase | Blue · foreskin fibroblast
          DNase | Violet · adult dermal fibroblast ChIP-seq
        </p>
        <div className="ainspect" aria-live="polite">
          {selected ? (
            <>
              <b>
                {data.tracks[selected.i].label} · {g.chr}:{fmt(selected.a + 1)}–
                {fmt(selected.b)} · {fmt(selected.b - selected.a)} bp
              </b>
              <p>
                Visible tracks overlapping this peak in the window, including
                itself ·{" "}
                {matches(Math.max(lo, selected.a), Math.min(hi, selected.b))}
              </p>
              <button
                onClick={() =>
                  nav(
                    500,
                    Math.floor((selected.a + selected.b - 1) / 2) - g.start,
                  )
                }
              >
                Zoom to peak
              </button>{" "}
              <button onClick={() => pick(undefined)}>Clear</button>
            </>
          ) : (
            <>
              <b>Transcript start · {fmt(g.start + 1)}</b>
              <p>
                {lo <= g.start && hi > g.start
                  ? "Visible tracks covering this base · " +
                    matches(g.start, g.start + 1)
                  : "Outside this window. Center on start to inspect it."}
              </p>
            </>
          )}
        </div>
        <div className="htabs">
          <a
            href={
              "https://genome.ucsc.edu/cgi-bin/hgTracks?db=hg19&position=" +
              encodeURIComponent(region)
            }
          >
            Open region in UCSC ↗
          </a>
          <a href={"/?genome#" + symbol}>GRCh38 gene view</a>
          {bed && (
            <a
              download={symbol + "-hg19-" + lo + "-" + hi + ".bed"}
              href={
                "data:text/plain;charset=utf-8," +
                encodeURIComponent(bed + "\n")
              }
            >
              Export visible peaks · BED
            </a>
          )}
        </div>
        <small>
          hg19 · 1-based display. BED preserves full intervals with zero-based
          starts and exclusive ends. The GRCh38 link follows the symbol only.
        </small>
      </section>
      <details className="hbox">
        <summary>
          Data provenance · {data.tracks.length} tracks and RefGene
        </summary>
        <p>
          UCSC ENCODE archive · UW DNase and Broad histone peaks. R1 and R2 are
          separate replicates. The anchor is the first NM_ accession
          alphabetically on the expected chromosome, one of potentially several
          transcripts.
        </p>
        {[...data.tracks, { ...data.reference, label: "RefGene" }].map((t) => (
          <p key={t.label}>
            <a href={t.url}>
              {t.label} · {t.url.split("/").pop()}
            </a>
            <br />
            <small>SHA-256 {t.sha256}</small>
          </p>
        ))}
      </details>
    </>
  );
}
export function Access() {
  const [data, set] = useState<Data | null>();
  useEffect(() => {
    fetch("/.local/accessibility.json")
      .then((r) => r.json())
      .then((d) => set(d?.genes?.COL1A1 ? d : null))
      .catch(() => set(null));
  }, []);
  return (
    <div className="hist access">
      <header>
        <div className="brand">
          <Atom />
          The Incomplete Human Project
        </div>
        <a href="/#nucleus">Nucleus</a>
        <a href="/?histones">Histones</a>
        <a href="/?epigenetics">Epigenetics</a>
      </header>
      <main className="hwrap">
        <small>Human · ENCODE · Fibroblasts</small>
        <h1>Chromatin accessibility</h1>
        <p className="hintro">
          Where can enzymes reach DNA? DNase-seq identifies regions sensitive to
          cutting. Compare those regions with histone marks near a gene’s
          transcription start.
        </p>
        {data ? (
          <Browser data={data} />
        ) : (
          <p role="status">
            {data === null
              ? "Local tracks unavailable. Run scripts/accessibility.py after preparing the genome, then rebuild the web app."
              : "Loading reference tracks…"}
          </p>
        )}
        <div className="hgrid">
          <section className="hbox">
            <small>Interpretation</small>
            <h2>What would confirm transcription?</h2>
            <p>
              Start with COL1A1. Compare both NHDF-Ad replicates, then check
              H3K4me3 and H3K27ac. Agreement supports accessibility near the
              start. A gap means no peak was called there. It cannot prove DNA
              is inaccessible.
            </p>
            <p>
              These experiments may involve different donors and conditions.
              Overlap does not establish co-occurrence in one cell, gene
              expression, an effect of aging or a causal relationship. Block
              height carries no signal information.
            </p>
            <p>
              RNA-seq can test for transcripts. DNA methylation and TET activity
              require separate evidence.
            </p>
            <div className="htabs">
              <a href="/?epigenetics#rna/1">Follow RNA</a>
              <a href="/?histones#TET1">Explore TET enzymes</a>
            </div>
          </section>
          <section className="hbox">
            <small>Research & external datasets</small>
            <h2>Trace the evidence</h2>
            {[
              [
                "Thurman et al. · Human accessibility atlas",
                "https://pubmed.ncbi.nlm.nih.gov/22955617/",
              ],
              [
                "ENCODE Consortium · DNA elements",
                "https://doi.org/10.1038/s41586-020-2493-4",
              ],
              [
                "UW · DNase-seq archive",
                "https://hgdownload.soe.ucsc.edu/goldenPath/hg19/encodeDCC/wgEncodeUwDnase/",
              ],
              [
                "Broad · Histone archive",
                "https://hgdownload.soe.ucsc.edu/goldenPath/hg19/encodeDCC/wgEncodeBroadHistone/",
              ],
              [
                "ENCODE · H3K27ac · ENCSR000APN",
                "https://www.encodeproject.org/experiments/ENCSR000APN/",
              ],
              [
                "ENCODE · Dermal RNA · ENCSR000CUH",
                "https://www.encodeproject.org/experiments/ENCSR000CUH/",
              ],
            ].map(([title, url]) => (
              <a className="hcta" key={url} href={url}>
                {title} ↗
              </a>
            ))}
            <p>
              Related studies and experiments provide context. Exact files
              appear under data provenance when loaded.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
