import { useState } from "react";
export type Identity = { handle: string; token: string };
export async function workspaceCall(
  path: string,
  token = "",
  payload?: unknown,
) {
  const r = await fetch("/api/v1/workspace/" + path, {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    headers: {
      "Content-Type": "application/json",
      "X-IHP-Request": "workspace",
      "X-IHP-Session": token,
    },
    body: JSON.stringify(payload),
  });
  if (!r.ok)
    throw Error(
      r.status === 401
        ? "Invalid or expired sign-in."
        : r.status === 409
          ? "Handle taken or project changed."
          : r.status === 400
            ? "Use a handle of 3–40 letters, numbers, _ or - and a password of 12–256 characters."
            : "Workspace unavailable.",
    );
  return r.json();
}
export function Account({
  user,
  switchUser,
  disabled,
}: {
  user?: Identity;
  switchUser: (u?: Identity) => Promise<void>;
  disabled: boolean;
}) {
  const [handle, name] = useState(""),
    [password, pass] = useState(""),
    [error, report] = useState(""),
    [busy, lock] = useState(false);
  async function run(mode: string) {
    lock(true);
    report("");
    try {
      if (user) {
        await switchUser();
        return;
      }
      const u = await workspaceCall("auth/" + mode, "", { handle, password });
      pass("");
      await switchUser(u);
    } catch (e) {
      report(e instanceof Error ? e.message : "Unable to sign in.");
    } finally {
      lock(false);
    }
  }
  return (
    <fieldset disabled={disabled || busy} className="hbox">
      <div className="hrow">
        <b>{user ? "Signed in · " + user.handle : "Guest · browser storage"}</b>
        {user ? (
          <button onClick={() => run("logout")}>Sign out</button>
        ) : (
          <details>
            <summary>Sign in or register</summary>
            <div className="htabs">
              <input
                autoComplete="username"
                aria-label="Researcher handle"
                placeholder="Handle"
                value={handle}
                onChange={(e) => name(e.target.value)}
              />
              <input
                autoComplete="off"
                type="password"
                aria-label="Account password"
                placeholder="12+ characters"
                value={password}
                onChange={(e) => pass(e.target.value)}
              />
              <button onClick={() => run("login")}>Sign in</button>
              <button onClick={() => run("register")}>Register</button>
            </div>
            <small>
              Local accounts only. No password recovery. Guest projects stay in
              this browser. Export and import Markdown to copy a draft.
            </small>
          </details>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
    </fieldset>
  );
}
