import { useEffect, useState } from "react";
import { Atom, BookOpen, GitBranch, Save } from "lucide-react";
import papers from "./papers.json";
import "./workspace.css";
import { ResearchAssistant } from "./ResearchAssistant";
import { Studies } from "./Studies";
import {
  EvidencePanel,
  validRef,
  link,
  directions,
  type Assessment,
} from "./EvidencePanel";
import { Account, workspaceCall, type Identity } from "./Account";

const prompts = [
  ["Question", "What would you like to understand?"],
  [
    "Reference",
    "What does the reference group represent? Include the tissue and population.",
  ],
  ["Scenario", "What differs in the comparison group?"],
  ["Outcome", "Which measurement would support or challenge your idea?"],
  ["Timeline", "At which observed time points can the groups be compared?"],
  ["Limitations", "What could explain the difference besides your hypothesis?"],
  ["Notes", "Add source details, original Markdown or follow-up notes."],
];
type Draft = {
  title: string;
  answers: string[];
  refs: string[];
  assessments?: Assessment[];
};
type Version = Draft & { at: string; action: string };
type Project = { id: string; versions: Version[] };
const blank = (): Draft => ({
  title: "",
  answers: prompts.map(() => ""),
  refs: [],
});
const latest = (p: Project) => p.versions[p.versions.length - 1];
function markdown(d: Draft) {
  return [
    "# " + d.title,
    ...prompts.map(
      ([name], i) =>
        "## " +
        name +
        "\n\n" +
        d.answers[i]
          .split("\n")
          .map((line) => "> " + line)
          .join("\n"),
    ),
    "## Sources\n\n" +
      d.refs.map(link).join("\n") +
      (d.assessments?.length
        ? "\n\n## Assessments\n\n" + JSON.stringify(d.assessments)
        : ""),
  ].join("\n\n");
}
function parse(raw: string) {
  const d = blank(),
    lines = raw
      .replace(/^\uFEFF/, "")
      .replace(/\r\n?/g, "\n")
      .split("\n");
  d.title =
    lines
      .find((l) => l.startsWith("# "))
      ?.slice(2)
      .trim() || "Imported project";
  const sections = lines.join("\n").split(/^## /m);
  const ratings = sections.at(-1)?.startsWith("Assessments\n")
    ? sections.pop()
    : null;
  const known = sections
    .slice(1)
    .every((s, i) => s.split("\n")[0] === (prompts[i]?.[0] ?? "Sources"));
  if (
    known &&
    sections.length === prompts.length + 2 &&
    sections[0].trim() === "# " + d.title &&
    sections
      .at(-1)!
      .split("\n")
      .slice(1)
      .every(
        (l) =>
          !l.trim() ||
          /^https:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/[1-9]\d{0,8}\/$/.test(l) ||
          (l.startsWith("https://doi.org/10.") && validRef(l.slice(16))),
      )
  ) {
    d.answers = prompts.map((_, i) =>
      sections[i + 1]
        .split("\n")
        .slice(1)
        .filter((line) => line.length > 0)
        .map((line) => line.replace(/^> /, ""))
        .join("\n"),
    );
    d.refs = Array.from(
      new Set(
        sections
          .at(-1)!
          .split("\n")
          .slice(1)
          .filter((l) => l.trim())
          .map((l) =>
            l.startsWith("https://doi.org/") ? l.slice(16) : l.split("/")[3],
          ),
      ),
    );
    if (ratings) {
      try {
        const values = JSON.parse(ratings.slice(12));
        if (
          !Array.isArray(values) ||
          !values.every(
            (a) =>
              a &&
              d.refs.includes(a.source) &&
              directions.includes(a.direction) &&
              [a.group, a.claim, a.reason].every(
                (v) => typeof v === "string",
              ) &&
              (a.prerequisite === undefined ||
                typeof a.prerequisite === "string") &&
              Object.keys(a).every((k) =>
                [
                  "source",
                  "group",
                  "claim",
                  "reason",
                  "direction",
                  "prerequisite",
                ].includes(k),
              ),
          ) ||
          new Set(values.map((a) => a.source)).size !== values.length
        )
          throw Error();
        d.assessments = values;
      } catch {
        return {
          ...blank(),
          title: d.title,
          answers: prompts.map((_, i) => (i === 6 ? raw : "")),
        };
      }
    }
  } else d.answers[6] = raw;
  return d;
}
function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("ihp-notebooks", 1);
    req.onupgradeneeded = () =>
      req.result.createObjectStore("projects", { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function transact(update?: {
  project: Project;
  expected: number;
  remove?: boolean;
}) {
  const db = await database();
  return new Promise<Project[]>((resolve, reject) => {
    const tx = db.transaction("projects", update ? "readwrite" : "readonly");
    const store = tx.objectStore("projects");
    let rows: Project[] = [];
    function read() {
      const r = store.getAll();
      r.onsuccess = () => {
        rows = r.result;
      };
    }
    if (update) {
      const r = store.get(update.project.id);
      r.onsuccess = () => {
        if ((r.result?.versions.length ?? 0) !== update.expected) {
          tx.abort();
          return;
        }
        if (update.remove) store.delete(update.project.id);
        else store.put(update.project);
        read();
      };
    } else read();
    tx.oncomplete = () => {
      db.close();
      resolve(rows.sort((a, b) => latest(b).at.localeCompare(latest(a).at)));
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error);
    };
  });
}
export function Workspace() {
  const [projects, list] = useState<Project[]>([]),
    [id, select] = useState(""),
    [draft, edit] = useState(blank),
    [step, go] = useState(0),
    [dirty, mark] = useState(false),
    [status, say] = useState(""),
    [busy, lock] = useState(true),
    [pmid, setPmid] = useState("");
  const current = projects.find((p) => p.id === id);
  const [origin, setOrigin] = useState(0);
  const [session, refresh] = useState(0);
  const [user, setUser] = useState<Identity>();
  async function switchUser(next?: Identity) {
    if (!allowed()) {
      if (next) await workspaceCall("logout", next.token);
      return;
    }
    lock(true);
    try {
      if (user)
        await workspaceCall("logout", user.token).catch(() => undefined);
      setUser(undefined);
      list([]);
      show(blank());
      const rows = next
        ? await workspaceCall("projects", next.token)
        : await transact();
      setUser(next);
      list(rows);
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    transact()
      .then(list)
      .catch(() => say("Browser storage unavailable. Export your work."))
      .finally(() => lock(false));
  }, []);
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      if (dirty) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function change(p: Partial<Draft>) {
    edit({ ...draft, ...p });
    mark(true);
    say("");
  }
  function allowed() {
    return !dirty || confirm("Discard unsaved changes?");
  }
  function show(d: Draft, key = "", changed = false) {
    refresh((n) => n + 1);
    setOrigin(0);
    edit({
      title: d.title,
      answers: d.answers,
      refs: d.refs,
      assessments: d.assessments ?? [],
    });
    select(key);
    go(0);
    mark(changed);
    say("");
    setPmid("");
  }
  async function commit(action: string, remove = false) {
    if (!remove && !draft.title.trim()) {
      say("Give this project a title first.");
      return;
    }
    const branch = action === "Branch";
    const previous = branch ? [] : (current?.versions ?? []);
    const key = branch || !id ? crypto.randomUUID() : id;
    const version = {
      ...draft,
      title: (branch ? "Copy of " : "") + draft.title.trim(),
      at: new Date().toISOString(),
      action:
        branch && current
          ? "Branched from " +
            current.versions[(origin || current.versions.length) - 1].title +
            " v" +
            (origin || current.versions.length)
          : action,
    };
    lock(true);
    try {
      const rows = user
        ? await workspaceCall("projects", user.token, {
            id: key,
            expected: previous.length,
            remove,
            draft: remove ? null : version,
          })
        : await transact({
            project: { id: key, versions: [...previous, version] },
            expected: previous.length,
            remove,
          });
      list(rows);
      show(remove ? blank() : version, remove ? "" : key);
      say(
        remove
          ? "Project and its history deleted."
          : (user ? "Saved to PostgreSQL · v" : "Saved locally · v") +
              (previous.length + 1),
      );
    } catch {
      say(
        "Could not save. Another tab may have changed this project or storage may be full. Export your draft before reloading.",
      );
    } finally {
      lock(false);
    }
  }
  function attach(value: string) {
    if (!validRef(value)) {
      say("Enter a numeric PubMed ID or bare DOI.");
      return;
    }
    change({ refs: Array.from(new Set([...draft.refs, value.toLowerCase()])) });
    setPmid("");
  }
  const [name, question] = prompts[step];
  return (
    <div className="hist notebook">
      <header>
        <div className="brand">
          <Atom />
          IHP Research
        </div>
        <a href="/">Explorer</a>
        <a href="/?access">Chromatin</a>
        <a href="/?clocks">Clocks</a>
      </header>
      <div className="hwrap">
        <small>Research workspace · Local preview</small>
        <div className="hrow">
          <h1>My projects</h1>
          <span role="status">
            {status || (dirty ? "Unsaved changes" : "")}
          </span>
        </div>
        <Account user={user} switchUser={switchUser} disabled={busy} />
        <p className="hintro">
          {user
            ? "Projects are stored in local PostgreSQL. Sign in again after refreshing or leaving the workspace."
            : "Guest drafts are visible to anyone using this browser profile. Export before clearing storage."}{" "}
          Leave out personal and patient data.
        </p>
        <fieldset disabled={busy}>
          <div className="wgrid">
            <div>
              <section className="hbox">
                <button onClick={() => allowed() && show(blank())}>
                  New project
                </button>
                <label className="import">
                  Import Markdown
                  <input
                    aria-label="Import Markdown"
                    type="file"
                    accept=".md,.markdown,text/markdown"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (!f || !allowed()) return;
                      if (f.size > 500000) {
                        say("Choose a Markdown file up to 500 KB.");
                        return;
                      }
                      lock(true);
                      try {
                        const d = parse(await f.text());
                        show(d, "", true);
                        if (d.answers[6]) go(6);
                        say(
                          "Imported as an unsaved draft. Review the text before saving.",
                        );
                      } catch {
                        say("Unable to read file.");
                      } finally {
                        lock(false);
                      }
                    }}
                  />
                </label>
                <h2>Saved · {projects.length}</h2>
                {projects.map((p) => (
                  <button
                    key={p.id}
                    className="wfile"
                    aria-pressed={p.id === id}
                    onClick={() => allowed() && show(latest(p), p.id)}
                  >
                    {latest(p).title}
                    <small>
                      v{p.versions.length} ·{" "}
                      {new Date(latest(p).at).toLocaleDateString()}
                    </small>
                  </button>
                ))}
              </section>
              {current && (
                <section className="hbox">
                  <h2>History</h2>
                  {current.versions
                    .map((v, i) => (
                      <button
                        key={i}
                        className="wfile"
                        onClick={() => {
                          if (allowed()) {
                            show(v, id, true);
                            setOrigin(i + 1);
                            say(
                              "Viewing v" +
                                (i + 1) +
                                ". Save to create a new revision.",
                            );
                          }
                        }}
                      >
                        v{i + 1} · {v.action}
                        <small>{new Date(v.at).toLocaleString()}</small>
                      </button>
                    ))
                    .reverse()}
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          "Delete this project, all saved versions and any unsaved edits?",
                        )
                      )
                        void commit("Delete", true);
                    }}
                  >
                    Delete project
                  </button>
                </section>
              )}
            </div>
            <div>
              <section className="hbox">
                <input
                  className="wtitle"
                  aria-label="Project title"
                  placeholder="Untitled project"
                  value={draft.title}
                  onChange={(e) => change({ title: e.target.value })}
                />
                <div className="htabs">
                  {prompts.map(([label], i) => (
                    <button
                      key={label}
                      aria-pressed={step === i}
                      onClick={() => go(i)}
                    >
                      {label}
                      {draft.answers[i].trim() ? " ✓" : ""}
                    </button>
                  ))}
                </div>
                <small>
                  Guided question {step + 1} of {prompts.length} · Manual entry
                </small>
                <h2>{question}</h2>
                <textarea
                  aria-label={name}
                  rows={6}
                  value={draft.answers[step]}
                  onChange={(e) =>
                    change({
                      answers: draft.answers.map((a, i) =>
                        i === step ? e.target.value : a,
                      ),
                    })
                  }
                />
                <div className="htabs">
                  <button onClick={() => go((step + 1) % prompts.length)}>
                    {step === 6 ? "Review question" : "Next question →"}
                  </button>
                  <button
                    className="wsave"
                    onClick={() => commit(current ? "Revision" : "Created")}
                  >
                    <Save /> Save project
                  </button>
                  <button onClick={() => commit("Branch")}>
                    <GitBranch /> Branch
                  </button>
                  <a
                    download="ihp-project.md"
                    href={
                      "data:text/markdown;charset=utf-8," +
                      encodeURIComponent(markdown(draft))
                    }
                  >
                    Export Markdown
                  </a>
                </div>
              </section>
              <ResearchAssistant
                key={user?.token ?? "guest"}
                session={session}
                field={draft.answers[step]}
                append={(note) => {
                  change({
                    answers: draft.answers.map((a, i) =>
                      i === 6 ? [a, note].filter(Boolean).join("\n\n") : a,
                    ),
                  });
                  go(6);
                }}
              />
              <section className="hbox">
                <small>Comparison plan · No simulated results</small>
                <h2>{draft.answers[0] || "Your research question"}</h2>
                <div className="wpair">
                  {[1, 2].map((i) => (
                    <div key={i}>
                      <b>{prompts[i][0]}</b>
                      <p>{draft.answers[i] || "Describe this group"}</p>
                    </div>
                  ))}
                </div>
                {[3, 4, 5].map((i) => (
                  <p key={i}>
                    <b>{prompts[i][0]}</b> {draft.answers[i] || "To be defined"}
                  </p>
                ))}
              </section>
              <section className="hbox">
                <small>Evidence · {draft.refs.length} linked</small>
                <h2>Publications</h2>
                <p>
                  Links are reading leads. Assess each paper before drawing
                  conclusions.
                </p>
                {draft.refs.map((r) => (
                  <div key={r} className="hrow">
                    <a href={link(r)} target="_blank" rel="noreferrer">
                      {r.startsWith("10.") ? "DOI" : "PMID"} {r} ↗
                    </a>
                    <button
                      onClick={() =>
                        change({
                          refs: draft.refs.filter((v) => v !== r),
                          assessments: draft.assessments?.filter(
                            (a) => a.source !== r,
                          ),
                        })
                      }
                    >
                      Remove {r}
                    </button>
                  </div>
                ))}
                <div className="htabs">
                  <input
                    aria-label="PubMed ID"
                    placeholder="PubMed ID or DOI"
                    value={pmid}
                    onChange={(e) => setPmid(e.target.value)}
                  />
                  <button onClick={() => attach(pmid.trim())}>Attach ID</button>
                </div>
                <Studies refs={draft.refs} attach={attach} />
                <EvidencePanel
                  refs={draft.refs}
                  claim={draft.answers[0]}
                  items={draft.assessments ?? []}
                  update={(assessments) => change({ assessments })}
                  attach={attach}
                />
                {papers.map((p) => (
                  <div key={p.id} className="wsource">
                    <a
                      href={"https://pubmed.ncbi.nlm.nih.gov/" + p.id + "/"}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <BookOpen />
                      {p.title} ↗
                    </a>
                    <div className="htabs">
                      <a href={p.route}>{p.topic}</a>
                      <button
                        disabled={draft.refs.includes(p.id)}
                        onClick={() => attach(p.id)}
                      >
                        {draft.refs.includes(p.id)
                          ? "Linked"
                          : "Attach " + p.id}
                      </button>
                    </div>
                  </div>
                ))}
              </section>
            </div>
          </div>
        </fieldset>
      </div>
    </div>
  );
}
