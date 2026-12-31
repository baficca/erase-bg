# ADR 001 - Own pipeline instead of wrapping a package | 2026-07-16

- **Status:** Accepted
- **Area:** Pipeline

## Context

I wanted to build a product that had to remove image backgrounds, without paying anyone, subscribing to a service, or opening its source. I didn't find a decent library that met all three conditions, but I found a good model under the MIT license, ISNet. I dropped the product and made the library anyway, as a study project not meant for production.

## Decision

The library uses the MIT model and implements everything around it: preparing the image, running the session, and applying the mask. The code is under the MIT license.

The scope stays small: one image per call, with no batches and no performance work beyond what the engine already gives.

## Why

I wanted to learn how background removal works, and writing the code around the model is what teaches it.

## Alternatives considered

- **A paid service or API:** has a cost, and teaches nothing about how it works.
- **An existing package:** ready to use, but hides the steps, and none that was good enough could be used for free in a closed-source product.

## Pros

- The library and the model can be used in any project, including closed-source ones.
- Every step can be read, tested, and changed here.

## Cons

- Slower and less complete than a library made for production.
- Mistakes in the image math are mine to find and fix.
