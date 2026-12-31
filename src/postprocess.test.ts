import { afterEach, describe, expect, test, vi } from "vitest";
import { postprocess } from "./postprocess";

/** Width and height of the model's mask. */
const MODEL_INPUT_SIZE = 1024;

/** Values stored per pixel in canvas image data: red, green, blue and alpha. */
const RGBA_CHANNEL_COUNT = 4;

/** Position of the alpha channel inside a pixel. */
const ALPHA_CHANNEL_OFFSET = 3;

/** Alpha of a fully visible pixel. */
const OPAQUE_ALPHA = 255;

function createFakeBitmap(width: number, height: number): ImageBitmap {
  return { width, height } as unknown as ImageBitmap;
}

function installFakeCanvas(width: number, height: number, blob: Blob | null) {
  // Every pixel starts opaque, like an ordinary photo.
  const outData = new Uint8ClampedArray(width * height * RGBA_CHANNEL_COUNT).fill(OPAQUE_ALPHA);
  const putImageDataCalls: ImageData[] = [];

  const ctx = {
    drawImage: vi.fn(),
    getImageData: vi.fn(() => ({ data: outData }) as unknown as ImageData),
    putImageData: vi.fn((imageData: ImageData) => putImageDataCalls.push(imageData)),
  };

  const canvas = {
    width: 0,
    height: 0,
    getContext: vi.fn(() => ctx),
    toBlob: vi.fn((cb: (b: Blob | null) => void) => cb(blob)),
  };

  vi.spyOn(document, "createElement").mockReturnValue(canvas as unknown as HTMLCanvasElement);

  return { canvas, outData, putImageDataCalls };
}

describe("postprocess", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("maps mask values back onto the alpha channel using letterbox geometry", async () => {
    const { outData } = installFakeCanvas(2, 2, new Blob(["fake"]));
    const bitmap = createFakeBitmap(2, 2);

    // 1:1 mapping — no letterbox padding, so maskIdx === y * 1024 + x.
    const maskData = new Float32Array(1024 * 1024);
    maskData[0 * 1024 + 0] = 0; // pixel (0,0)
    maskData[0 * 1024 + 1] = 1; // pixel (1,0)
    maskData[1 * 1024 + 0] = 0.5; // pixel (0,1)
    maskData[1 * 1024 + 1] = 0.25; // pixel (1,1)

    await postprocess({ data: maskData } as never, bitmap, 0, 0, 2, 2);

    // Uint8ClampedArray rounds fractional values to the nearest integer.
    expect(outData[3]).toBe(0); // pixel (0,0) alpha
    expect(outData[7]).toBe(255); // pixel (1,0) alpha
    expect(outData[11]).toBe(128); // pixel (0,1) alpha (127.5 rounded)
    expect(outData[15]).toBe(64); // pixel (1,1) alpha (63.75 rounded)
  });

  test("combines the mask with the transparency the image already had", async () => {
    const width = 3;
    const height = 1;
    const { outData } = installFakeCanvas(width, height, new Blob(["fake"]));
    const bitmap = createFakeBitmap(width, height);

    const transparentAlpha = 0;
    const halfTransparentAlpha = 128;
    const originalAlphas = [transparentAlpha, halfTransparentAlpha, halfTransparentAlpha];
    originalAlphas.forEach((alpha, x) => {
      outData[x * RGBA_CHANNEL_COUNT + ALPHA_CHANNEL_OFFSET] = alpha;
    });

    // The photo fills the first row of the mask, one mask column per image column.
    const maskData = new Float32Array(MODEL_INPUT_SIZE * MODEL_INPUT_SIZE);
    maskData.set([1, 1, 0.5]);

    await postprocess({ data: maskData } as never, bitmap, 0, 0, width, height);

    const resultAlphas = originalAlphas.map((_, x) => outData[x * RGBA_CHANNEL_COUNT + ALPHA_CHANNEL_OFFSET]);
    expect(resultAlphas).toEqual([transparentAlpha, halfTransparentAlpha, halfTransparentAlpha / 2]);
  });

  test.each([
    { width: 2048, height: 2048, offsetX: 0, offsetY: 0, newWidth: 1024, newHeight: 1024 },
    { width: 2048, height: 1536, offsetX: 0, offsetY: 128, newWidth: 1024, newHeight: 768 },
    { width: 1536, height: 2048, offsetX: 128, offsetY: 0, newWidth: 768, newHeight: 1024 },
  ])(
    "reads the last row and column of a $width×$height image from the edges of the photo in the mask",
    async ({ width, height, offsetX, offsetY, newWidth, newHeight }) => {
      const { outData } = installFakeCanvas(width, height, new Blob(["fake"]));
      const bitmap = createFakeBitmap(width, height);

      // Only the last row and column of the photo area are foreground, so reading anywhere else
      // gives a transparent pixel.
      const maskData = new Float32Array(MODEL_INPUT_SIZE * MODEL_INPUT_SIZE);
      const lastPhotoColumn = offsetX + newWidth - 1;
      const lastPhotoRow = offsetY + newHeight - 1;
      for (let y = offsetY; y <= lastPhotoRow; y++) {
        maskData[y * MODEL_INPUT_SIZE + lastPhotoColumn] = 1;
      }
      for (let x = offsetX; x <= lastPhotoColumn; x++) {
        maskData[lastPhotoRow * MODEL_INPUT_SIZE + x] = 1;
      }

      await postprocess({ data: maskData } as never, bitmap, offsetX, offsetY, newWidth, newHeight);

      const alphaAt = (x: number, y: number) => outData[(y * width + x) * RGBA_CHANNEL_COUNT + ALPHA_CHANNEL_OFFSET];
      const lastColumnAlphas = Array.from({ length: height }, (_, y) => alphaAt(width - 1, y));
      const lastRowAlphas = Array.from({ length: width }, (_, x) => alphaAt(x, height - 1));

      expect(lastColumnAlphas.every((alpha) => alpha === OPAQUE_ALPHA)).toBe(true);
      expect(lastRowAlphas.every((alpha) => alpha === OPAQUE_ALPHA)).toBe(true);
    },
  );

  test("rejects when the canvas cannot be converted to a blob", async () => {
    const bitmap = createFakeBitmap(1, 1);
    installFakeCanvas(1, 1, null);

    const maskData = new Float32Array(1024 * 1024);

    await expect(postprocess({ data: maskData } as never, bitmap, 0, 0, 1, 1)).rejects.toThrow(
      "Failed to convert canvas to blob",
    );
  });
});
