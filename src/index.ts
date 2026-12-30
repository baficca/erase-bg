import { postprocess } from "./postprocess";
import { preprocess } from "./preprocess";
import { getInferenceSession } from "./session";
import type { EraseBgConfig } from "./types";

export type { EraseBgConfig };

const DEFAULT_CONFIG: Required<EraseBgConfig> = {
  modelUrl: "/models/model.onnx",
};

/**
 * Removes the background from an image file entirely in the browser using an
 * ONNX segmentation model (no server required).
 *
 * Pipeline:
 * 1. Decodes the file into an {@link ImageBitmap}.
 * 2. Letterbox-scales and normalizes it for the model ({@link preprocess}).
 * 3. Runs inference via a lazily-loaded, singleton ONNX session ({@link getInferenceSession}).
 * 4. Maps the predicted mask back to the original resolution and writes the
 *    alpha channel ({@link postprocess}).
 * 5. Returns the result as a transparent PNG {@link Blob}.
 *
 * @example
 * ```ts
 * import { eraseBg } from 'erase-bg';
 *
 * const input = document.querySelector<HTMLInputElement>('#file')!;
 * input.addEventListener('change', async () => {
 *   const blob = await eraseBg(input.files![0], { modelUrl: '/models/model.onnx' });
 *   document.querySelector('img')!.src = URL.createObjectURL(blob);
 * });
 * ```
 *
 * @param blob - Image data to process (any {@link Blob} or {@link File} containing a supported image format).
 * @param config - Optional configuration (e.g. custom model URL).
 * @returns A PNG {@link Blob} of the image with the background removed.
 * @throws {Error} If the model output is missing.
 */
export async function eraseBg(blob: Blob, config?: EraseBgConfig): Promise<Blob> {
  const { modelUrl } = { ...DEFAULT_CONFIG, ...config };
  const bitmap = await createImageBitmap(blob);
  const { tensor, offsetX, offsetY, newWidth, newHeight } = await preprocess(bitmap);
  const session = await getInferenceSession(modelUrl);
  const output = await session.run({ input: tensor });
  const mask = output.output;

  if (!mask) throw new Error("Model output is missing");
  return postprocess(mask, bitmap, offsetX, offsetY, newWidth, newHeight);
}
