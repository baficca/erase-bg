# Erase BG

[![CI/CD](https://github.com/thebarbadev/erase-bg/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/thebarbadev/erase-bg/actions/workflows/ci-cd.yml)

Remove image backgrounds entirely in the browser — no server, no API key, no data leaves the device.

**[Live demo →](https://thebarbadev.github.io/erase-bg/)**

The library runs an [ISNet](https://huggingface.co/imgly/isnet-general-onnx) ONNX segmentation model via [ONNX Runtime Web](https://onnxruntime.ai/docs/get-started/with-javascript/web.html), using WebGPU when available and falling back to WASM.

| Before | After |
|---|---|
| ![Before](./docs/images/before.png) | ![After](./docs/images/after.png) |

## Requirements

- Browser environment (uses `ImageBitmap`, `canvas`, `onnxruntime-web`)
- An ISNet-compatible ONNX model (see [model setup](#model-setup))

## Installation

This library isn't published to the npm registry. To use it, build a local tarball and install it directly into your project.

In this repo:

```bash
bun install
bun run build
bun pm pack
```

This produces a `thebarbadev-erase-bg-<version>.tgz` file. In your project, install it from the path to that file:

```bash
npm install /path/to/thebarbadev-erase-bg-0.1.0.tgz
# or
yarn add /path/to/thebarbadev-erase-bg-0.1.0.tgz
# or
pnpm add /path/to/thebarbadev-erase-bg-0.1.0.tgz
# or
bun add /path/to/thebarbadev-erase-bg-0.1.0.tgz
```

## Quick start

```ts
import { eraseBg } from '@thebarbadev/erase-bg';

const input = document.querySelector<HTMLInputElement>('#file')!;

input.addEventListener('change', async () => {
  const blob = await eraseBg(input.files![0], { modelUrl: '/models/model.onnx' });
  document.querySelector<HTMLImageElement>('#result')!.src = URL.createObjectURL(blob);
});
```

## API

The library exposes a single function: pass in the image blob and, optionally, a config object to point to a custom ONNX model path.

### `eraseBg(blob, config?)`

| Parameter | Type | Description |
|---|---|---|
| `blob` | `Blob` | Image data to process. Any `Blob` or `File` containing a supported image format. |
| `config` | `EraseBgConfig` | Optional configuration object. |

Returns `Promise<Blob>` — a transparent PNG of the input image with the background removed.

Throws if the model output is missing.

### `EraseBgConfig`

| Property | Type | Default | Description |
|---|---|---|---|
| `modelUrl` | `string` | `'/models/model.onnx'` | URL to the ONNX segmentation model. |

## Model setup

Download the pre-trained ISNet model from Hugging Face:

```
https://huggingface.co/imgly/isnet-general-onnx
```

Place the `.onnx` file in your project's public directory (e.g. `public/models/model.onnx`) and pass the URL to `eraseBg`:

```ts
await eraseBg(file, { modelUrl: '/models/model.onnx' });
```

The ONNX session is a module-level singleton — the model is downloaded and compiled only once per page load, regardless of how many times `eraseBg` is called.

## How it works

```
File → ImageBitmap → preprocess → ONNX inference → postprocess → PNG Blob
```

1. **Preprocess** — letterbox-scales the image to 1024×1024, normalizes pixel values to [0, 1], and builds a `[1, 3, 1024, 1024]` float32 tensor.
2. **Inference** — runs the tensor through the ONNX model to obtain a per-pixel foreground probability mask.
3. **Postprocess** — maps the mask back to the original image resolution, writes the alpha channel, and exports the result as a PNG blob.

## Browser compatibility

| Feature | Used for | Fallback |
|---|---|---|
| WebGPU | Fast GPU inference | WASM (automatic) |
| `canvas` | Image processing | — |
| `ImageBitmap` | Efficient image decoding | — |

## About this project

Built as a focused, from-scratch implementation of client-side background
removal — covering the full pipeline (preprocessing, ONNX inference,
postprocessing) rather than wrapping an existing library. Not intended
to replace production-grade tools like `@imgly/background-removal-js`;
the goal here was understanding and implementing the pipeline end-to-end.

## License

MIT © [TheBarba](https://thebarba.dev)
