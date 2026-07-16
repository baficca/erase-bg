# erase-bg-demo

React demo showcasing `@thebarbadev/erase-bg` — client-side background removal, no server, no API key.

## Context

- Consumes `@thebarbadev/erase-bg` (sibling repo) as a dependency, installed from a local tarball (`npm pack` in that repo, not published to npm registry).
- The ONNX model (ISNet) is **not bundled or committed** — `modelUrl` points directly to the model file hosted on Hugging Face, so no large binary lives in this repo.
- Stack: React + TypeScript only, no React Compiler (project is small, no re-render performance pressure — not worth the added build complexity).
- Linting: ESLint (not Oxlint — project is small enough that Oxlint's speed advantage doesn't matter, and ESLint's plugin ecosystem, especially `eslint-plugin-react-hooks`, is more complete).
- Fully static — no backend. Meant to be hosted on GitHub Pages (or similar static host). Remember to set the correct `base` path for GH Pages project sites.

## Goal

This demo exists to prove two separate things, intentionally:
1. That the `erase-bg` library works end-to-end in a real app.
2. That the author can build a non-trivial React UI — not just a form wrapping one function call.

For (2), the plan is to go beyond a minimal file-input demo:
- Drag & drop with a processing queue (multiple images, not just one)
- Before/after comparison with a slider
- Session history of processed images
- Real loading states (model download vs. inference vs. done) — the model download is slow on first load, so this is a genuine UX problem to solve, not decoration

## Related

- Library repo: `git@github.com:thebarbadev/erase-bg.git`