"""One private, aggregate-only GitHub snapshot. Run from a trusted installation."""
import json
import os
import subprocess
from datetime import datetime, timezone
from html import escape
from pathlib import Path

import psycopg
from psycopg.types.json import Jsonb

REPO = "relaxInStyle/incomplete-human"


def api(path, *flags):
    return subprocess.check_output(
        [os.getenv("GH_BIN", "gh"), "api", "--hostname", "github.com",
         "repos/" + REPO + path, *flags], text=True, encoding="utf8", timeout=120
    )


def fetch():
    meta = json.loads(api(""))
    result = dict(created=meta["created_at"][:10], stars=meta["stargazers_count"],
                  forks=meta["forks_count"])
    counts = api("/contributors?per_page=100", "--paginate", "--jq", "length")
    result["contributors"] = sum(map(int, counts.splitlines()))
    for name in ("views", "clones", "paths", "referrers"):
        prefix = "/traffic/popular/" if name in ("paths", "referrers") else "/traffic/"
        raw = json.loads(api(prefix + name))
        if name in ("views", "clones"):
            result[name] = {x["timestamp"][:10]: [x["count"], x["uniques"]]
                            for x in raw[name] if x["timestamp"][:10] >= result["created"]}
        else:
            key = "path" if name == "paths" else "referrer"
            result[name] = [[x[key].split("?")[0].split("#")[0], x["count"], x["uniques"]]
                            for x in raw]
    return result


def save(db, stamp, data):
    db.execute("""CREATE TABLE IF NOT EXISTS analytics.github (
        day date PRIMARY KEY, captured timestamptz NOT NULL, metrics jsonb NOT NULL)""")
    db.execute("""CREATE TABLE IF NOT EXISTS analytics.events (
        day date, label text, responses integer CHECK(responses >= 0),
        PRIMARY KEY(day,label))""")
    db.execute("""INSERT INTO analytics.github VALUES (%s,%s,%s)
        ON CONFLICT(day) DO UPDATE SET captured=excluded.captured, metrics=excluded.metrics
        WHERE excluded.captured >= github.captured""", (stamp.date(), stamp, Jsonb(data)))


def table(title, headings, rows):
    def row(values, tag):
        return "<tr>" + "".join(f"<{tag}>{escape(str(v))}</{tag}>" for v in values) + "</tr>"
    return (f"<h2>{title}</h2><table>" + row(headings, "th")
            + "".join(row(r, "td") for r in rows) + "</table>")


def render(db):
    history = db.execute("SELECT captured,metrics FROM analytics.github ORDER BY day").fetchall()
    stamp, latest = history[-1]
    out = ["""<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width">
    <title>IHP · GitHub adoption</title><style>
    body{max-width:960px;margin:auto;padding:4%;font:16px/1.5 system-ui;color:#163349;background:#f4f8fa}
    h2{color:#10695e;margin-top:2em}table{background:white;width:100%;border-collapse:collapse}
    th,td{padding:9px;text-align:right;border-bottom:1px solid #d7e4ec;overflow-wrap:anywhere}
    th:first-child,td:first-child{text-align:left}th{background:#14364b;color:white}
    </style><small>INCOMPLETE HUMAN PROJECT / PRIVATE</small><h1>GitHub adoption</h1>""",
    f"Updated {stamp.astimezone(timezone.utc):%Y-%m-%d %H:%M} UTC · {latest['stars']} stars · "
    f"{latest['forks']} forks · {latest['contributors']} contributor accounts",
    "<p>Latest observed totals per UTC day. Current periods may be partial. Missing days are "
    "excluded. Daily uniques cannot be added to count distinct people across days.</p>"]
    daily = {"views": {}, "clones": {}}
    for _, metrics in history:
        for key in daily:
            daily[key].update(metrics[key])
    for title, fmt in (("Annual", "%Y"), ("Monthly", "%Y-%m"), ("Weekly", "%G-W%V"),
                       ("Daily", "%Y-%m-%d")):
        groups = {}
        for key, records in daily.items():
            for day, pair in records.items():
                period = datetime.fromisoformat(day).strftime(fmt)
                groups.setdefault(period, {"views": [], "clones": []})[key].append(pair)
        def summary():
            for period, group in sorted(groups.items(), reverse=True):
                values = [period]
                for pairs in group.values():
                    values += [sum(p[0] for p in pairs) if pairs else "—",
                               pairs[0][1] if title == "Daily" and pairs else len(pairs)]
                yield values
        unit = "uniques" if title == "Daily" else "days"
        out.append(table(title, ["Period", "Views", "View "+unit, "Clones", "Clone "+unit], summary()))
    out.append(table("Growth snapshots", ["UTC", "Stars", "Forks", "Contributors"],
                     ((s.astimezone(timezone.utc).date(), m["stars"], m["forks"], m["contributors"])
                      for s, m in reversed(history))))
    for key in ("referrers", "paths"):
        out.append(table("Top "+key+" · latest 14-day window", ["Source", "Views", "Uniques"],
                         latest[key]))
    def events():
        for day, label, replies in db.execute("SELECT * FROM analytics.events ORDER BY day DESC"):
            def window(start):
                from datetime import timedelta
                values = [daily["views"].get((day + timedelta(days=i)).isoformat())
                          for i in range(start, start+7)]
                return sum(v[0] for v in values) if all(values) and day + timedelta(days=start+6) < stamp.date() else "—"
            yield label, day, window(-7), window(0), replies if replies is not None else "—"
    out.append(table("Outreach · association only", ["Event", "UTC", "Prior 7 days", "First 7 days", "Replies"], events()))
    return "".join(out)


if __name__ == "__main__":
    stamp = datetime.now(timezone.utc)
    metrics = fetch()
    with psycopg.connect(connect_timeout=8) as db:
        save(db, stamp, metrics)
        db.commit()
        page = render(db)
    tmp = Path("dashboard.tmp")
    tmp.write_text(page, encoding="utf8")
    tmp.replace("dashboard.html")
    print(stamp.isoformat(), "snapshot saved")
