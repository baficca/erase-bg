# ADR 005 - Resize with the canvas, keeping proportions | 2026-07-16

- **Status:** Accepted
- **Amended by:** [ADR 010](010-white-letterbox-bars.md)
- **Area:** Pipeline

## Context

The model only takes 1024×1024 images, so every photo has to be resized before it runs, and the mask has to be brought back to the original size after.

## Decision

The canvas resizes the photo with `drawImage`. The photo keeps its proportions, centered, and the rest of the square is filled with black (letterbox). To apply the mask, each pixel of the original looks up its nearest point in the mask.

## Why

The canvas is a native web API, and using it is simpler than writing the resizing math by hand, which wasn't my focus with this project. I didn't record why I kept the proportions.

## Alternatives considered

- **Resizing by hand, pixel by pixel:** full control over the result, but more math to write and maintain.

## Pros

- Little code, and the browser does the resizing.
- No image processing library to depend on.
- The model sees the subject undistorted.

## Cons

- The resizing can vary slightly between browsers.
- Part of the model's input is spent on black bars when the photo isn't square.
- Using the nearest point of the mask gives harder edges in large photos.
