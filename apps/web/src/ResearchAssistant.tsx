import { useEffect, useRef, useState } from "react";
const defaults = {
  ollama: "qwen2.5:3b",
  anthropic: "",
  openrouter: "openrouter/free",
};
type Provider = keyof typeof defaults;
export function ResearchAssistant({
  field,
  append,
}: {
  field: string;
  append: (note: string) => void;
}) {
  const [provider, choose] = useState<Provider>("ollama"),
    [model, setModel] = useState(defaults.ollama),
    [key, setKey] = useState(""),
    [prompt, edit] = useState(""),
    [reply, setReply] = useState(""),
    [error, report] = useState(""),
    [busy, setBusy] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const cloud = provider !== "ollama";
  function reset() {
    controller.current?.abort();
    controller.current = null;
    setBusy(false);
    setKey("");
    setReply("");
    report("");
    edit("");
  }
  async function send() {
    if (!model.trim() || !prompt.trim() || (cloud && !key.trim())) {
      report("Enter the model, message and any required key.");
      return;
    }
    if (cloud && (prompt.includes(key.trim()) || model.includes(key.trim()))) {
      report("Keep the key in its separate field.");
      return;
    }
    if (
      cloud &&
      !confirm(
        "Send only the visible message to " +
          provider +
          " using " +
          model +
          "? The provider may retain data and charge your account.",
      )
    )
      return;
    const c = new AbortController();
    controller.current = c;
    setBusy(true);
    report("");
    setReply("");
    setKey("");
    try {
      const r = await fetch("/api/v1/assistant", {
        method: "POST",
        signal: c.signal,
        cache: "no-store",
        redirect: "error",
        headers: {
          "Content-Type": "application/json",
          "X-IHP-Request": "draft",
          ...(cloud ? { "X-IHP-Key": key.trim() } : {}),
        },
        body: JSON.stringify({ provider, model: model.trim(), prompt }),
      });
      const data = await r.json();
      if (c.signal.aborted) return;
      if (!r.ok) {
        report(
          typeof data.detail === "string" ? data.detail : "Request failed.",
        );
        return;
      }
      setReply(
        "Unreviewed AI draft · " +
          provider +
          " · " +
          data.model +
          "\n" +
          data.reply,
      );
    } catch {
      if (!c.signal.aborted)
        report(
          "Local assistant unavailable. Check that the IHP API is running.",
        );
    } finally {
      if (controller.current === c) {
        controller.current = null;
        setBusy(false);
      }
    }
  }
  return (
    <details
      className="hbox assistant"
      onToggle={(e) => {
        if (!e.currentTarget.open) reset();
      }}
    >
      <summary>Research assistant · Ask a model</summary>
      <p>
        Only the message below is sent, with IHP drafting instructions. No
        automatic access to project files, publications or Longevity Claw tools.
        Review answers before saving.
      </p>
      <fieldset disabled={busy}>
        <div className="htabs">
          <label>
            Provider{" "}
            <select
              aria-label="AI provider"
              value={provider}
              onChange={(e) => {
                reset();
                const p = e.target.value as Provider;
                choose(p);
                setModel(defaults[p]);
              }}
            >
              <option value="ollama">Ollama · local</option>
              <option value="anthropic">Anthropic</option>
              <option value="openrouter">OpenRouter</option>
            </select>
          </label>
          {cloud ? (
            <input
              aria-label="Model ID"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="Model ID from your provider"
            />
          ) : (
            <select
              aria-label="Local model"
              value={model}
              onChange={(e) => {
                setModel(e.target.value);
                setReply("");
              }}
            >
              {["qwen2.5:3b", "longevity:latest", "llama3.1:8b"].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          )}
        </div>
        {cloud && (
          <>
            <p>
              Your key passes through the local IHP server to {provider} for one
              request. IHP clears the field on send and never saves the key.
              Skip browser password saving. Cloud messages may incur fees or be
              retained. Keep sensitive information out.
            </p>
            <input
              type="password"
              aria-label="Provider API key"
              autoComplete="off"
              spellCheck={false}
              placeholder="One-request API key"
              value={key}
              onChange={(e) => setKey(e.target.value)}
            />
          </>
        )}
        <div className="htabs">
          <button disabled={!field.trim()} onClick={() => edit(field)}>
            Copy current answer into message
          </button>
          <button
            onClick={() =>
              edit(
                "Help me clarify this research question. What evidence would challenge it?\n\n" +
                  field,
              )
            }
          >
            Review my question
          </button>
        </div>
        <textarea
          rows={5}
          aria-label="Assistant message"
          maxLength={12000}
          placeholder="Ask about a concept or explain your research question…"
          value={prompt}
          onChange={(e) => edit(e.target.value)}
        />
        <div className="htabs">
          <button className="wsave" onClick={send}>
            {cloud ? "Review and send" : "Ask locally"}
          </button>
          <button onClick={reset}>Clear assistant</button>
        </div>
      </fieldset>
      {busy && <button onClick={reset}>Stop waiting</button>}
      {error && <p role="alert">{error}</p>}
      {reply && (
        <div className="wreply">
          <p>{reply}</p>
          <div className="htabs">
            <button
              onClick={() => {
                append(reply);
                setReply("");
              }}
            >
              Add draft to Notes
            </button>
            <button
              onClick={() => {
                edit(
                  "Consider this earlier draft:\n" +
                    reply +
                    "\n\nFollow-up question: ",
                );
                setReply("");
              }}
            >
              Ask a follow-up
            </button>
          </div>
        </div>
      )}
    </details>
  );
}
