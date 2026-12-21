# Local research workspace

Open [Projects](http://127.0.0.1:8711/?projects) in the [local preview](LOCAL.md). Name a project, enter a question and move between the seven prompts. Compare the reference and scenario, attach PubMed identifiers and choose **Save project**. A reading lead does not establish that a paper supports the hypothesis. The guided prompts are fixed. They do not call a model or produce simulated results.

## Storage and recovery

IndexedDB stores saved versions in the current browser profile and origin. Use the same host and port to reopen them. This is local storage without authentication or encryption by IHP. Anyone with access to that profile may read it. Do not enter sensitive data. Clearing site data or losing the profile can erase projects. No project contents are sent to Ollama or to the catalog. Opening external publication links contacts PubMed.

Select a previous version and save to append a new revision, or branch for a separate copy. A stale tab cannot overwrite a newer revision. Export any unsaved work before reloading. Deletion removes the local project and its versions after confirmation. It does not remove separate branches or exported files.

Export writes the current draft to Markdown, excluding history. Import accepts files up to 500 KB. IHP sections restore structured fields. Other Markdown is preserved as inert text under Notes. Review it before saving. Large exports may exceed the import limit.

## Optional public-title tagging

Run `python scripts/tag_papers.py` with local Ollama and qwen2.5:3b installed. It reads the three public titles in apps/web/src/papers.json and writes unreviewed category suggestions to ignored data/private/paper-tags.json. Each run replaces only that draft file. It never edits curated topics or scores. In the first local trial the model labeled the aging article chromatin. Check every suggestion against the paper.

This is a single batch. LIFE, account-level permissions, a permanent audit trail, conversational inference and continuous ingestion remain future work.
