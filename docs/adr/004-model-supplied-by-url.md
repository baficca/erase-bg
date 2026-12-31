# ADR 004 - The model is supplied by URL | 2026-07-16

- **Status:** Accepted
- **Area:** API

## Context

The ISNet model is 176 MB, or 88 MB in its half-precision version (fp16).

## Decision

The package doesn't include the model. Whoever uses the library passes its address in `modelUrl`. The demo uses the fp16 version straight from Hugging Face.

## Why

The model is already available on Hugging Face, so I don't want to redistribute it and have to host and update it myself. It also keeps a large binary out of the package, the repository, and its history.

## Alternatives considered

- **Shipping the model with the library:** nothing to set up, but means redistributing and maintaining a file that someone else already publishes.

## Pros

- The package stays small.
- Each project chooses the version of the model and where to host it.

## Cons

- Using the library takes one more setup step.
- The demo stops working if Hugging Face moves or removes the file.
