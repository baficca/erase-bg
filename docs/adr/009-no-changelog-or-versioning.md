# ADR 009 - No changelog or versioning | 2026-12-31

- **Status:** Accepted
- **Area:** Infra

## Context

I was about to fix a few bugs, and had to decide whether to record the changes in a changelog and release versions with SemVer. The library isn't published to npm ([ADR 006](006-not-published-to-npm.md)), and the demo always uses the code on `main`.

## Decision

There's no changelog, no tags, and no releases. The version in `package.json` stays at 0.1.0.

## Why

A changelog and SemVer help whoever installs a library by version decide when to update, and nobody does that here. The commits already say what changed, and the ADRs say why.

## Alternatives considered

- **Writing `CHANGELOG.md` by hand:** clear to read, but would mostly repeat the commits.
- **GitHub Releases only:** no file to maintain, but the notes would live outside the repository.
- **git-cliff or release-please:** automatic, but too much tooling for a study project.

## Pros

- Nothing extra to maintain with each change.

## Cons

- Anyone who builds the package can't tell two builds apart by the version.
- If the library is ever published, both have to start from there.
