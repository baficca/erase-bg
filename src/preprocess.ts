import * as ort from "onnxruntime-web";
import type { PreprocessResult } from "./types";

/** Value subtracted from each color channel, from the model's `preprocessor_config.json`. */
const MODEL_CHANNEL_MEAN = 128;

/** Value each centered channel is divided by, from the model's `preprocessor_config.json`. */
const MODEL_CHANNEL_STANDARD_DEVIATION = 256;

/** Values stored per pixel in canvas image data: red, green, blue and alpha. */
const RGBA_CHANNEL_COUNT = 4;

/**
 * Color behind the photo, seen by the model in the letterbox bars and in the transparent parts of the
 * source. It's white because black bars made the model miss parts of the subject on some photos.
 */
const LETTERBOX_COLOR = "white";

/** Converts a color channel from the canvas (0 to 255) to the range the model expects. */
function normalizeChannelValue(channelValue: number): number {
  const centeredValue = channelValue - MODEL_CHANNEL_MEAN;
  return centeredValue / MODEL_CHANNEL_STANDARD_DEVIATION;
}

/**
 * Prepares an {@link ImageBitmap} for model inference.
 *
 * Steps:
 * 1. Letterbox-scales the image to fit inside a 1024×1024 canvas while
 *    preserving the aspect ratio. The unused area is filled with white.
 * 2. Reads back the pixel data and converts it to a channels-first
 *    `float32` array, normalizing each channel as `(value - 128) / 256`.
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
  ctx.fillStyle = LETTERBOX_COLOR;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, offsetX, offsetY, newWidth, newHeight);

  const { data: imageData }: ImageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

  const pixelCount = canvas.width * canvas.height;
  const float32 = new Float32Array(3 * pixelCount);

  for (let pixelIndex = 0; pixelIndex < pixelCount; pixelIndex++) {
    const redIndex = pixelIndex * RGBA_CHANNEL_COUNT;
    float32[pixelIndex] = normalizeChannelValue(imageData[redIndex]!); // R
    float32[pixelIndex + pixelCount] = normalizeChannelValue(imageData[redIndex + 1]!); // G
    float32[pixelIndex + pixelCount * 2] = normalizeChannelValue(imageData[redIndex + 2]!); // B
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
