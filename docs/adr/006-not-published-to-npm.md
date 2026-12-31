# ADR 006 - Not published to npm | 2026-07-16

- **Status:** Accepted
- **Area:** Infra

## Context

A library is usually published to npm, so that others can install it by name.

## Decision

The library isn't published. Whoever wants to use it builds the package from the repository.

## Why

I made it to study, not to be used in production.

## Alternatives considered

- **Publishing to npm:** easier to install, but suggests support and stability that a study project doesn't promise.

## Pros

- No published versions to support.
- The API can change freely.

## Cons

- Installing takes a few manual steps.
