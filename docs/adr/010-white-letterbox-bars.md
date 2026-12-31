# ADR 010 - White letterbox bars | 2026-12-31

- **Status:** Accepted
- **Area:** Pipeline
- **Amends:** [ADR 005](005-resize-with-the-canvas.md)

## Context

In [ADR 005](005-resize-with-the-canvas.md) I kept the proportions and filled the rest of the 1024×1024 square with black bars. On some photos the bars made the model miss part of the subject, which came out almost transparent.

## Decision

I fill the bars with white. The proportions are kept, and the mask is mapped back the same way as before. The transparent parts of a source image also reach the model as white.

## Why

In tests where black bars failed, white bars took the foreground from 11.67% to 22.88%, and the undecided pixels (10% to 90%) from 13.43% to 2.20%. Stretching did about as well in those tests, but lost large parts of the subject on portrait photos.

## Alternatives considered

- **Black bars:** what I chose in ADR 005.
- **Gray bars:** almost the same result as white (23.42% of foreground and 2.43% undecided in the same tests).
- **Stretching to fill the square, with no bars:** worse on portrait photos.

## Pros

- The model finds more of the subject where black bars made it miss parts.
- The model still sees the subject undistorted.

## Cons

- It isn't better in every case: in tests, a few results got slightly worse than with black bars.
