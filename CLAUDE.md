# erase-bg-demo

React demo showcasing `@thebarbadev/erase-bg` — client-side background removal, no server, no API key.

## Context

- Consumes `@thebarbadev/erase-bg` (sibling repo) as a dependency, installed from a local tarball (`npm pack` in that repo, not published to npm registry).
- The ONNX model (ISNet) is **not bundled or committed** — `modelUrl` points directly to the model file hosted on Hugging Face, so no large binary lives in this repo.
- Stack: React + TypeScript only, no React Compiler (project is small, no re-render performance pressure — not worth the added build complexity).
- Linting: ESLint (not Oxlint — project is small enough that Oxlint's speed advantage doesn't matter, and ESLint's plugin ecosystem, especially `eslint-plugin-react-hooks`, is more complete).
- Fully static — no backend. Meant to be hosted on GitHub Pages (or similar static host). Remember to set the correct `base` path for GH Pages project sites.
- Queue processes one image at a time, sequentially — a single ONNX session/model is shared across all items in the queue, downloaded once per session. Do not parallelize.

## Goal

This demo exists to show the `erase-bg` library functionality.

## Code Style

- Claude Code is just a tool, it doesn't co-author code. Do not write commit messages with "Co-Authored by Claude Code".
- Only comment complex code.

## Related

- Library repo: `git@github.com:thebarbadev/erase-bg.git`