# Private GitHub adoption report

Phase 1 operations tool. No AI calls, application telemetry or public dashboard. Run a reviewed installation outside the checkout. Never schedule a mutable contributor branch with account credentials.

Use Python 3.12, psycopg[binary]==3.3.10, PostgreSQL and an authenticated GitHub CLI with repository traffic access. Create a dedicated database and grant a non-admin login ownership of the analytics schema only. Configure PGHOST, PGPORT, PGUSER, PGDATABASE and a private password file. Run python /trusted/path/collect.py daily in an access-controlled output folder. Run python -m unittest from this source directory to test formatting.

The first run creates analytics.github and analytics.events. Each successful run replaces the current UTC day's snapshot and dashboard.html. Back up the schema with pg_dump -Fc -n analytics and test pg_restore in an isolated database. Keep encrypted backups on a separate device. Check max(captured) daily. A failed fetch leaves the previous snapshot intact.

[GitHub traffic](https://docs.github.com/en/rest/metrics/traffic) covers a rolling 14 days. We retain daily snapshots indefinitely, use the newest available observation for each day and omit dates before creation. Rankings are overlapping top-ten lists, including repository and documentation paths. Never sum them. Missing days are unknown. Star, fork and contributor totals are snapshots. GitHub contributor counts can lag and include automated accounts. Clones do not prove installation or use.

For a video, paper, announcement or outreach cohort, enter an aggregate event using SQL in the private database. Use a public campaign label and no identities.

    INSERT INTO analytics.events(day,label,responses)
    VALUES (CURRENT_DATE,'Example campaign',NULL)
    ON CONFLICT(day,label) DO UPDATE SET responses=excluded.responses;

Replace the example with real values. Update responses manually from documented counts. The next report compares complete seven-day view windows before and from the event. A dash indicates incomplete coverage. Timing alone cannot demonstrate causality.

## Future website

Evaluate self-hosted Umami before launch. Review consent, retention, access, deletion and low-count suppression. Consider coarse geography, duration, repeat use, voluntary institutional affiliation and aggregate model, simulation and API counts. Separate self-declared automation from unknown clients. Exclude private queries, inputs, results and identifying data. Publish updated privacy terms before collection. No website tracking is enabled.
