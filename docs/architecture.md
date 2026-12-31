# Architecture

One public function, `eraseBg`, runs an image through a segmentation model in the browser and returns a transparent PNG. For reasons, see the [technical decisions](technical-decisions.md); for the page that shows it, the [demo](demo.md).

## Pipeline

```mermaid
flowchart LR
    image(["Image blob"]) --> bitmap["Decode to ImageBitmap"]
    bitmap --> preprocess["Preprocess: letterbox, tensor"]
    preprocess -- "image tensor" --> inference["Inference: ONNX session"]
    inference -- "mask" --> postprocess["Postprocess: mask to alpha"]
    bitmap -- "original pixels" --> postprocess
    preprocess -. "letterbox geometry" .-> postprocess
    postprocess --> png(["PNG blob"])
```

- **Preprocess** (`src/preprocess.ts`): the model only takes 1024×1024 images. The image is scaled to fit without distortion, and the rest is filled with white (letterbox, [ADR 010](adr/010-white-letterbox-bars.md)). The pixels become a tensor, the array of numbers the model reads, with each color channel normalized as `(value - 128) / 256`, as the model's `preprocessor_config.json` asks.
- **Inference** (`src/session.ts`): the model answers with a mask, the probability of each pixel being foreground.
- **Postprocess** (`src/postprocess.ts`): for each pixel of the original image, finds the matching point of the mask by undoing the letterbox, and multiplies the transparency of the image by it, so what was already transparent stays transparent. It samples at the center of the pixel and stays inside the area the photo takes up in the mask, so the edges never read the white bars or wrap to another row. The colors come from the original, so the result keeps its resolution.

## Session

A session is the model loaded and ready to run. It's created on the first call and kept for the life of the page, so the model is downloaded and compiled once. Calling with another `modelUrl` replaces it.

It runs on WebGPU, or on WASM (the processor) when WebGPU isn't available. WASM is much slower, and blocks the page while it runs.

## Tests

The tests replace the canvas and ONNX Runtime with fakes, so they cover the calculations and the flow, not the quality of the cutout. That takes a real image and the real model in a browser.
