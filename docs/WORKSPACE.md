# Local research workspace

Open [Projects](http://127.0.0.1:8711/?projects) in the [local preview](LOCAL.md). Name a project, enter a question and move between the seven prompts. Compare the reference and scenario, attach PubMed identifiers and choose **Save project**. A reading lead does not establish that a paper supports the hypothesis. The guided prompts are fixed. The optional assistant is separate.

## Ask a model

Expand **Research assistant** below the project editor. Type a message or copy the current answer into it. Check the message before sending. Ollama is the default and uses the local server at 127.0.0.1 on port 11434. The three model tags are configured for this installation. The longevity tag selects a language model. It does not start the separate Longevity Claw agent or invoke its research tools.

For Anthropic, enter an available model ID and your own developer API key. For OpenRouter, the default is openrouter/free. Choosing a different ID may incur charges. The local server forwards a fixed drafting instruction and only the visible message to the selected service. Cloud providers can retain messages and route them to other providers. Keep sensitive material out. The key goes in the separate password field, never in a project or message. Decline browser password storage. The key is cleared on send, closing the assistant or switching providers. IHP does not persist it. Use only on a trusted local device. Never expose this unauthenticated preview as a public service.

Use **Ask a follow-up** to place the previous reply in an editable new message. **Add draft to Notes** copies an attributed, unreviewed draft. Save the project to retain it. Saving or switching projects clears the assistant. Stopping a request in the browser cannot undo processing or charges already incurred. Set IHP_OLLAMA_CHECK=1 for the optional local browser check. Cloud tests use fake keys and simulated responses.

## Storage and recovery

IndexedDB stores saved versions in the current browser profile and origin. Use the same host and port to reopen them. This is local storage without authentication or encryption by IHP. Anyone with access to that profile may read it. Do not enter sensitive data. Clearing site data or losing the profile can erase projects. The assistant only receives text you choose to send. Opening external publication links contacts PubMed.

Select a previous version and save to append a new revision, or branch for a separate copy. A stale tab cannot overwrite a newer revision. Export any unsaved work before reloading. Deletion removes the local project and its versions after confirmation. It does not remove separate branches or exported files.

Export writes the current draft to Markdown, excluding history. Import accepts files up to 500 KB. IHP sections restore structured fields. Other Markdown is preserved as inert text under Notes. Review it before saving. Large exports may exceed the import limit.

## Optional public-title tagging

Run `python scripts/tag_papers.py` with local Ollama and qwen2.5:3b installed. It reads the three public titles in apps/web/src/papers.json and writes unreviewed category suggestions to ignored data/private/paper-tags.json. Each run replaces only that draft file. It never edits curated topics or scores. In the first local trial the model labeled the aging article chromatin. Check every suggestion against the paper.

This is a single batch. LIFE, account-level permissions, a permanent audit trail and continuous ingestion remain future work.
