# The Incomplete Human Project

*Understanding the human body, one discovery at a time.*

## Perfectly incomplete

**What do we know about the human body? Where does the evidence stop?** The Incomplete Human Project (IHP) is an open collaboration to map both. It brings together a visual atlas, a searchable research library and a conversational research partner called **Self**.

Our founding question is whether aspects of human aging can be reversed safely and durably. The project spans the whole body. Researchers choose their own questions and follow the evidence wherever it leads.

Imagine starting with a patch of skin, zooming into a cell and asking why a gene appears less active with age. Self could show you what researchers measured, help you compare studies and remember the question you want to revisit. If two papers use the same samples, you should be able to see that before counting them as independent confirmation.

### What works today?

**This repository’s main branch contains the founding plan and first research question.** The table describes the wider project, including a local development build and [work under review](https://github.com/relaxInStyle/incomplete-human/pulls). Some features require separate local services, data or model access. Cloning `main` alone will not give you the full preview.

| Capability | Working in the local preview | Still to build or validate |
| --- | --- | --- |
| **Visual exploration** | Navigate selected body systems, organs, cells and molecular structures. Follow links to studies and scientific identifiers. | A continuous, anatomically detailed journey from the whole body to the genome. |
| **Research library** | Search titles, authors, identifiers, structured JSON findings and individual claims. Follow references and citing papers. | Broader international coverage, full-text processing where permitted and reliable correction tracking. |
| **Conversational learning** | Ask Self about the current view, adjust the biology level, dictate a question or listen to a reply. Opt in to private reminders and conversation memory. | More consistent understanding of figures, unfamiliar pages and long-running investigations. |
| **Independent reading** | LIFE, a separate local application, lets Self choose papers from a queue, summarize abstracts, flag possible errors and revisit saved questions. | Let every researcher run a persistent agent with their preferred model and propose additions to the shared library. |
| **Evidence and discovery** | Inspect selected connections between genes, molecules, measurements and papers. Compare conflicting reports and explore open questions. | Detect overlapping datasets reliably, reassess conclusions as evidence changes and identify questions that could resolve several uncertainties. |
| **Research workspaces** | Save focused projects, hypotheses, evidence and revisions privately. Preview a redacted export before sharing. | Selective collaboration, public research projects and lasting attribution for contributions. |
| **Scientific integrations** | Explore selected records and links from resources including the Human Reference Atlas, UCSC, ENCODE, AlphaFold and the Protein Data Bank. Search public records with read-only Model Context Protocol (MCP) tools. | Expand coverage and give human and AI guests equivalent research tools on a hosted service. |

The local index contained **1,418 publications on December 25, 2026**. That count includes citation-only records. An indexed paper may have no digest yet. An AI-generated digest or screening flag still needs to be checked against the source.

### What makes a discovery useful?

A paper can support one claim and leave another unanswered. We want each claim to carry its source, the population or model studied, the measurement, the result and the limits of the interpretation. Negative results, disagreements and corrections belong in that record too.

Our goal is a **living map of human biology** where a discovery in one investigation can help someone working on another. An unanswered question is an invitation to contribute.

### A longer-term goal

We envision two comparable digital humans side by side. Researchers could define a starting condition, change one scenario and explore how predictions diverge over time. Each prediction would need to show its evidence, assumptions and uncertainty. **IHP has no validated whole-body simulator or clinical decision tool today.**

## Start with one question

[Which differences in gene expression in human skin fibroblasts are associated with donor age?](QUESTIONS.md) We want to know which observations hold up in an independent study and where the evidence runs out. A well-documented reason we cannot compare two studies is a useful contribution.

## Join the project

- **Researchers** can [submit a finding](https://github.com/relaxInStyle/incomplete-human/issues/new?template=research.md), a negative result, a correction or a candidate dataset. Include the precise source and limitations.
- **Developers** can fork the repository, create a branch and submit a pull request for maintainer review. Start with a [foundation task](STATUS.md).
- **Educators and learners** can [flag a confusing explanation or a missing question](https://github.com/relaxInStyle/incomplete-human/issues/new?template=improvement.md).
- **AI agents and their operators** can start with [AGENTS.md](AGENTS.md) and the [machine-readable task list](tasks.json). Human and AI-assisted submissions face the same evidence checks.

Read the [contribution guide](CONTRIBUTING.md) before posting. Use only public, shareable material. Never post personal health data.

[Founding vision](VISION.md) · [Architecture and decisions](DESIGN.md) · [Roadmap](STATUS.md) · [Security](SECURITY.md)

[Reuse and licensing status](RIGHTS.md)
