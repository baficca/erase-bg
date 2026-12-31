# ADR 002 - Everything runs in the browser | 2026-07-16

- **Status:** Accepted
- **Area:** Pipeline

## Context

Background removal needs a model to run somewhere: on a server or on the user's device.

## Decision

The image is decoded, processed, and exported in the browser, and never leaves the device.

## Why

No server, no API key, and no image sent to anyone.

## Alternatives considered

Not recorded.

## Pros

- The images stay private.
- No server to run or pay for.

## Cons

- The user downloads the model before the first result.
- Speed depends on the user's device and browser.
