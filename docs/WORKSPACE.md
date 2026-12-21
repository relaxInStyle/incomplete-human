# Local research workspace

Open [Projects](http://127.0.0.1:8711/?projects) in the [local preview](LOCAL.md). Name a project, enter a question and move between the seven prompts. Compare the reference and scenario, attach PubMed identifiers and choose **Save project**. A reading lead does not establish that a paper supports the hypothesis. The guided prompts are fixed. The optional assistant is separate.

## Ask a model

Enter a gene symbol, clock name or publication topic into **Search IHP**. The lookup matches keywords against installed reference records, clock descriptions and citations. Select **Include in message** to inspect the exact context before sending. Search results are reading leads. The model cannot execute tools on its own.

Expand **Research assistant** below the project editor. Type a message or copy the current answer into it. Check the message before sending. Ollama is the default and uses the local server at 127.0.0.1 on port 11434. The three model tags are configured for this installation. The longevity tag selects a language model. It does not start the separate Longevity Claw agent or invoke its research tools.

For Anthropic, enter an available model ID and your own developer API key. OpenRouter defaults to openrouter/free. Other models may incur charges. The local server forwards a drafting instruction and the visible message. Providers may retain or route messages. Keep sensitive material out. Use the separate key field and decline browser password storage. Select **Reuse key in this tab** to retain it in memory across requests and project saves. Otherwise each send clears the field. **Forget key**, closing the assistant, changing provider or account, and leaving the workspace clear the key. Each cloud submission still requires confirmation. Keep this preview on a trusted local device.

Use **Ask a follow-up** to place the previous reply in an editable new message. **Add draft to Notes** copies an attributed, unreviewed draft. Save the project to retain it. Saving or switching projects clears the assistant. Stopping a request in the browser cannot undo processing or charges already incurred. Set IHP_OLLAMA_CHECK=1 for the optional local browser check. Cloud tests use fake keys and simulated responses.

## Storage and recovery

Register a local handle and a unique password of at least 12 characters. There is no password recovery. PostgreSQL stores salted password hashes and session digests. The session token stays in page memory and expires after 12 hours. Sign out to revoke it immediately. After leaving or refreshing the workspace, sign in again. The database stores account-scoped project versions and a minimal activity history of registration, login, logout, save and deletion. Deletion retains event metadata. The owner of the local database can access records. No public hosting or multi-device sync is configured.

Guest drafts never migrate automatically. Export the draft, sign in, import and save to copy one version into your account.

Guest mode uses IndexedDB in the current browser profile and origin. Anyone with access to that profile may read guest drafts. Clearing site data can erase them. Opening an external link contacts the destination service.

Select a previous version and save to append a new revision, or branch for a separate copy. A stale tab cannot overwrite a newer revision. Export any unsaved work before reloading. Deletion removes the local project and its versions after confirmation. It does not remove separate branches or exported files.

Export writes the current draft to Markdown, excluding history. Import accepts files up to 500 KB. IHP sections restore structured fields. Other Markdown is preserved as inert text under Notes. Review it before saving. Large exports may exceed the import limit.

## Publication registry and direct support share v1

The registry groups the active local clock snapshot by lowercased DOI, normalizing encoded slashes. It shows one citation and all clock names for each DOI. It does not download papers, check retractions or reconcile PMIDs with DOIs. Enter additional identifiers manually. External links and citation metadata require verification.

Enter one claim under Question. Attach a DOI or PMID, name the cohort or dataset, choose a direction and record the supporting figure or observation. Reuse a group name for overlapping sources. Each complete group counts once. The percentage is the number of groups with only supporting ratings divided by all assessed direct groups. Mixed and inconclusive groups count in the denominator. Zero assessed groups yields no percentage. Researchers assign these labels. The score describes their selected evidence and cannot establish truth or independence.

Give a source a prerequisite to assess a necessary assumption separately. Each source has one target per project revision. Changing targets resets the direction. Changing the question excludes old ratings until reconfirmed. Save revisions to preserve the evidence trail. Automatic recalculation operates on project edits only. External updates and dependency chains across projects remain future work.

## Optional public-title tagging

Run `python scripts/tag_papers.py` with local Ollama and qwen2.5:3b installed. It reads the three public titles in apps/web/src/papers.json and writes unreviewed category suggestions to ignored data/private/paper-tags.json. Each run replaces only that draft file. It never edits curated topics or scores. In the first local trial the model labeled the aging article chromatin. Check every suggestion against the paper.

This is a single batch. LIFE and continuous ingestion remain future work.
