# Technical decisions

An architecture decision record (ADR) is a short note on one decision: what was going on, what was chosen, what else was on the table, and what follows from it. Only decisions with a real alternative or a lasting consequence get one. For how things work today, see [architecture](architecture.md).

## Adding one

1. Create `adr/NNN-short-title.md` with the next number. Numbers follow the date of the decision.
2. Title it `# ADR NNN - Title | YYYY-MM-DD`, then list **Status** (`Accepted` or `Superseded`) and **Area** (`Pipeline`, `API`, `Build`, `Demo`, or `Infra`).
3. Write the sections **Context**, **Decision**, **Why** (what settled it, in one to three sentences), **Alternatives considered**, **Pros**, and **Cons**. If something isn't known, write "not recorded".
4. If it replaces a decision, add `Supersedes ADR 00X` to the new one, and set the old one to `Superseded` with `Superseded by ADR 00Y`. If it changes only part, use `Amends` and `Amended by`; the old one stays `Accepted`. Link both ways, and leave the rest of the old record as it was.
5. Add a row below.

## Records

| ADR | Title | Date | Area | Status |
|---|---|---|---|---|
| [001](adr/001-own-pipeline.md) | [Own pipeline instead of wrapping a package](adr/001-own-pipeline.md) | 2026-07-16 | Pipeline | Accepted |
| [002](adr/002-everything-runs-in-the-browser.md) | [Everything runs in the browser](adr/002-everything-runs-in-the-browser.md) | 2026-07-16 | Pipeline | Accepted |
| [003](adr/003-isnet-on-onnx-runtime-web.md) | [ISNet on ONNX Runtime Web, WebGPU first](adr/003-isnet-on-onnx-runtime-web.md) | 2026-07-16 | Pipeline | Accepted |
| [004](adr/004-model-supplied-by-url.md) | [The model is supplied by URL](adr/004-model-supplied-by-url.md) | 2026-07-16 | API | Accepted |
| [005](adr/005-resize-with-the-canvas.md) | [Resize with the canvas, keeping proportions](adr/005-resize-with-the-canvas.md) | 2026-07-16 | Pipeline | Accepted |
| [006](adr/006-not-published-to-npm.md) | [Not published to npm](adr/006-not-published-to-npm.md) | 2026-07-16 | Infra | Accepted |
| [007](adr/007-demo-in-the-same-repository.md) | [Demo in the same repository, published by GitHub Actions](adr/007-demo-in-the-same-repository.md) | 2026-12-30 | Demo | Accepted |
| [008](adr/008-bun-tsdown-and-biome.md) | [Bun, tsdown, and Biome for tooling](adr/008-bun-tsdown-and-biome.md) | 2026-12-30 | Build | Accepted |
| [009](adr/009-no-changelog-or-versioning.md) | [No changelog or versioning](adr/009-no-changelog-or-versioning.md) | 2026-12-31 | Infra | Accepted |
| [010](adr/010-white-letterbox-bars.md) | [White letterbox bars](adr/010-white-letterbox-bars.md) | 2026-12-31 | Pipeline | Accepted |
