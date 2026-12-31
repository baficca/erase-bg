# ADR 008 - Bun, tsdown, and Biome for tooling | 2026-12-30

- **Status:** Accepted
- **Area:** Build

## Context

The project used npm and tsup, with ESLint only in the demo. TypeScript 7 no longer ships the compiler API that tsup 9 and typescript-eslint depend on, so neither works with it.

## Decision

Bun installs the packages and runs the scripts, tsdown builds the library, and Biome lints and formats the library and the demo. The tests stay on Vitest.

## Why

TypeScript 7 required leaving tsup and ESLint. I already know Bun and Biome and I'm used to working with them.

## Alternatives considered

- **Staying on TypeScript 6:** keeps tsup and ESLint, but only postpones the change.

## Pros

- One Biome configuration covers the library and the demo.
- No linter or build tool depends on the old compiler API.

## Cons

- Biome doesn't report every React problem that ESLint did, such as setting state inside an effect.
