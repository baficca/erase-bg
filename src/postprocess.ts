import type { InferenceSession } from "onnxruntime-web";

/** Width and height of the model's input, and so of the mask it returns. */
const MODEL_INPUT_SIZE = 1024;

/** Values stored per pixel in canvas image data: red, green, blue and alpha. */
const RGBA_CHANNEL_COUNT = 4;

/** Position of the alpha channel inside a pixel. */
const ALPHA_CHANNEL_OFFSET = 3;

/**
 * Finds the mask column (or row) for an image column (or row). It samples at the center of the image
 * pixel and never leaves the area the photo takes up in the mask.
 */
function maskPositionForPixel(pixelPosition: number, imageSize: number, scaledSize: number, padding: number): number {
  const pixelCenter = pixelPosition + 0.5;
  const positionInPhoto = Math.floor((pixelCenter * scaledSize) / imageSize);
  const lastPositionInPhoto = scaledSize - 1;
  return padding + Math.min(lastPositionInPhoto, positionInPhoto);
}

/**
 * Applies the model's segmentation mask to the original image and returns a
 * transparent-background PNG as a {@link Blob}.
 *
 * The mask tensor produced by the model covers a 1024×1024 letterboxed canvas.
 * This function reverses the letterbox transform — using the same `offsetX`,
 * `offsetY`, `newWidth`, and `newHeight` values from {@link preprocess} — to
 * map each output pixel back to the correct mask sample. That sample multiplies
 * the alpha of the original-resolution image, so pixels that were already
 * transparent stay that way.
 *
 * @param mask - Raw model output tensor containing per-pixel foreground
 *   probabilities in [0, 1] over the 1024×1024 input space.
 * @param bitmap - Original source image (used for color data and dimensions).
 * @param offsetX - Horizontal letterbox padding returned by {@link preprocess}.
 * @param offsetY - Vertical letterbox padding returned by {@link preprocess}.
 * @param newWidth - Scaled image width returned by {@link preprocess}.
 * @param newHeight - Scaled image height returned by {@link preprocess}.
 * @returns PNG blob of the original image with the background removed.
 */
export async function postprocess(
  mask: InferenceSession.OnnxValueMapType[string],
  bitmap: ImageBitmap,
  offsetX: number,
  offsetY: number,
  newWidth: number,
  newHeight: number,
): Promise<Blob> {
  const maskData = mask.data as Float32Array;

  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Failed to get canvas context");

  ctx.drawImage(bitmap, 0, 0);

  const outImageData = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
  const { data: outData } = outImageData;

  for (let y = 0; y < bitmap.height; y++) {
    for (let x = 0; x < bitmap.width; x++) {
      const maskX = maskPositionForPixel(x, bitmap.width, newWidth, offsetX);
      const maskY = maskPositionForPixel(y, bitmap.height, newHeight, offsetY);
      const maskIndex = maskY * MODEL_INPUT_SIZE + maskX;
      const pixelIndex = (y * bitmap.width + x) * RGBA_CHANNEL_COUNT;
      const alphaIndex = pixelIndex + ALPHA_CHANNEL_OFFSET;
      const originalAlpha = outData[alphaIndex]!;
      const foregroundProbability = maskData[maskIndex]!;
      outData[alphaIndex] = originalAlpha * foregroundProbability;
    }
  }

  ctx.putImageData(outImageData, 0, 0);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (!b) {
        return reject(new Error("Failed to convert canvas to blob"));
      }
      resolve(b);
    }, "image/png");
  });
}
