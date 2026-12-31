<div align="center">

# Erase BG

Remove image backgrounds right in the browser. No server, no API key, and no image ever leaves the device.

[![CI/CD](https://github.com/thebarbadev/erase-bg/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/thebarbadev/erase-bg/actions/workflows/ci-cd.yml)

**[Try the live demo →](https://thebarbadev.github.io/erase-bg/)**

| Before | After |
|:---:|:---:|
| <img src="./docs/images/before.png" alt="Gray sneakers on a pink and blue background" width="320"> | <img src="./docs/images/after.png" alt="The same sneakers with the background removed" width="320"> |

</div>

## ✨ What it does

- ✂️ **Removes the background of an image** and returns a transparent PNG, at the original resolution.
- 🔒 **Keeps images private.** All processing happens on the user's device.
- ⚡ **Runs on the GPU** with WebGPU, and falls back to WASM on its own when WebGPU isn't available.
- 🧩 **One function to learn:** an image goes in, a PNG comes out.
- 📦 **Loads the model once** per page, however many images you process.
- 🔷 **Written in TypeScript**, with types included.

## 💡 Why

It started with a product I wanted to build, which needed to remove image backgrounds. I had three conditions: not paying anyone for it, not subscribing to a service, and not having to open the source of what I was building. I couldn't find a decent library that met all three, but along the way I came across a good model under the MIT license, [ISNet](https://huggingface.co/imgly/isnet-general-onnx).

The product never happened, but I wanted to build this part anyway, to learn how it actually works. So I took the model and wrote everything around it myself. (I guess the background was the best part of the product, haha.)

That makes this a study project, not meant for production. It handles one image at a time, and squeezing out every bit of performance was never the point. I'm not taking pull requests, but feel free to fork it and make it yours.

## 🚀 Getting started

### 1. Install the library

As a study project, it isn't published to npm, so build the package from this repository:

```bash
bun install
bun run build
bun pm pack
```

Then install the generated file in your project, with the package manager you use:

```bash
bun add /path/to/thebarbadev-erase-bg-0.1.0.tgz
```

### 2. Get the model

Download one of the versions of [ISNet from Hugging Face](https://huggingface.co/imgly/isnet-general-onnx/tree/main/onnx) and put it in your project's public folder, for example `public/models/model.onnx`:

| File | Size |
|---|---|
| `model.onnx` | 176 MB |
| `model_fp16.onnx`, half precision, used in the demo | 88 MB |

### 3. Remove a background

```ts
import { eraseBg } from "@thebarbadev/erase-bg";

const fileInput = document.querySelector<HTMLInputElement>("#file")!;
const resultImage = document.querySelector<HTMLImageElement>("#result")!;

fileInput.addEventListener("change", async () => {
  const file = fileInput.files?.[0];
  if (!file) return;

  const cutout = await eraseBg(file, { modelUrl: "/models/model.onnx" });
  resultImage.src = URL.createObjectURL(cutout);
});
```

The first call takes longer, because it downloads the model.

## 📚 API

### `eraseBg(blob, config?)`

Returns a `Promise<Blob>` with the transparent PNG.

| Parameter | Type | Description |
|---|---|---|
| `blob` | `Blob` | The image, as a `Blob` or `File`, in any format the browser can open. |
| `config.modelUrl` | `string` | Address of the ONNX model. Default: `/models/model.onnx`. |

The promise is rejected if the image can't be read or the model can't be loaded or run.

> [!NOTE]
> Process one image at a time: wait for a call to finish before starting the next. Overlapping calls fail on WebGPU.

## 🧠 How it works

1. **Prepare the image.** The model only takes 1024×1024 images, so the photo is scaled to fit without distortion and the rest is filled with white.
2. **Run the model.** ISNet, a neural network trained to separate the subject from the background, says how likely each pixel is to be part of the subject. That result is called a mask.
3. **Apply the mask.** The mask is mapped back to the original size and combined with the transparency of the image, so what was already transparent stays that way. The colors stay as they were.

The details are in the [architecture](docs/architecture.md), and the reasons behind the main choices in the [technical decisions](docs/technical-decisions.md).

## 🛠️ Stack

- **TypeScript** for the library and the demo.
- **ONNX Runtime Web** runs the model, on WebGPU or WASM. It's the only runtime dependency.
- **Canvas 2D** reads the pixels and writes the PNG.
- **Vitest** for the tests.
- **Bun**, **tsdown**, and **Biome** for tooling.
- **React + Vite + Tailwind CSS** in the [demo](docs/demo.md).

## 🙏 Credits

- [ISNet](https://github.com/xuebinqin/DIS), by Xuebin Qin and co-authors, in the [ONNX version](https://huggingface.co/imgly/isnet-general-onnx) published by IMG.LY.
- [`@imgly/background-removal`](https://github.com/imgly/background-removal-js), which inspired this project.

## 📄 License

MIT © [TheBarba](https://thebarba.dev)
