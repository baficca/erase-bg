import * as ort from "onnxruntime-web";
import type { PreprocessResult } from "./types";

/**
 * Prepares an {@link ImageBitmap} for model inference.
 *
 * Steps:
 * 1. Letterbox-scales the image to fit inside a 1024×1024 canvas while
 *    preserving the aspect ratio. The unused area is filled with black.
 * 2. Reads back the pixel data and converts it to a channels-first
 *    `float32` array normalized to [0, 1].
 * 3. Wraps the array in an ONNX tensor of shape `[1, 3, 1024, 1024]`.
 *
 * The returned offsets and scaled dimensions are required by {@link postprocess}
 * to map the model's output mask back to the original image coordinates.
 *
 * @param bitmap - Source image decoded as an {@link ImageBitmap}.
 * @returns Tensor plus the letterbox geometry needed for postprocessing.
 */
export async function preprocess(bitmap: ImageBitmap): Promise<PreprocessResult> {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;

  const scale = Math.min(canvas.width / bitmap.width, canvas.height / bitmap.height);
  const newWidth = Math.round(bitmap.width * scale);
  const newHeight = Math.round(bitmap.height * scale);
  const offsetX = Math.round((1024 - newWidth) / 2);
  const offsetY = Math.round((1024 - newHeight) / 2);

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Failed to get canvas 2d context");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, offsetX, offsetY, newWidth, newHeight);

  const { data: imageData }: ImageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

  const float32 = new Float32Array(3 * canvas.width * canvas.height);
  const stride = canvas.width * canvas.height;

  for (let i = 0; i < stride; i++) {
    const idx = i * 4;
    float32[i] = imageData[idx]! / 255; // R
    float32[i + stride] = imageData[idx + 1]! / 255; // G
    float32[i + stride * 2] = imageData[idx + 2]! / 255; // B
    // ignore alpha (A)
  }

  const tensor = new ort.Tensor("float32", float32, [1, 3, canvas.width, canvas.height]);

  return {
    tensor,
    offsetX,
    offsetY,
    newWidth,
    newHeight,
  };
}
