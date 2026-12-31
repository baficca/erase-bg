# ADR 003 - ISNet on ONNX Runtime Web, WebGPU first | 2026-07-16

- **Status:** Accepted
- **Area:** Pipeline

## Context

Running in the browser takes a segmentation model and an engine able to run it there.

## Decision

The library runs ISNet (`imgly/isnet-general-onnx`) with ONNX Runtime Web. It uses WebGPU when available and falls back to WASM.

## Why

WebGPU gives fast inference, and WASM covers the browsers without it. The ISNet model is under the MIT license, so it can be used for free in any project ([ADR 001](001-own-pipeline.md)).

## Alternatives considered

Not recorded.

## Pros

- The same code runs with and without WebGPU, and the engine picks.
- In one test on a desktop, WebGPU took about 0.5 s per image.

## Cons

- In the same test, WASM took about 7.7 s per image and blocked the page. That's accepted, because the library is a study project.
- The engine adds a `.wasm` file of about 26 MB to the download.
- The input size is fixed at 1024×1024, so fine detail in larger images is lost in the mask.
