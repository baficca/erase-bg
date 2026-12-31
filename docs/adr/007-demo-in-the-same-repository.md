# ADR 007 - Demo in the same repository, published by GitHub Actions | 2026-12-30

- **Status:** Accepted
- **Area:** Demo

## Context

The demo had its own repository and installed the library from a local `.tgz` file, whose path had stopped existing. It was published by hand with `gh-pages`.

## Decision

The demo lives in `demo/`, with its history merged, its own `package.json`, and the library linked from the root. Every push to `main` tests the library, builds the demo, and publishes it to GitHub Pages.

## Why

The library is the project, and the demo exists to show it, so both should change and be published together.

## Alternatives considered

- **Two repositories:** the library would have to be packed or published for each change to reach the demo.
- **Publishing with `gh-pages`:** works, but by hand, and keeps the built site in a branch.

## Pros

- The site always shows the library as it is on `main`.
- A change that breaks the demo's build stops the publication.

## Cons

- Two installs and two lockfiles.
- The library must be built before the demo.
