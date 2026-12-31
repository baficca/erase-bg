import { afterEach, describe, expect, test, vi } from "vitest";
import { preprocess } from "./preprocess";

// From the model's preprocessor_config.json (imgly/isnet-general-onnx).
const MODEL_CHANNEL_MEAN = 128;
const MODEL_CHANNEL_STANDARD_DEVIATION = 256;

function createFakeBitmap(width: number, height: number): ImageBitmap {
  return { width, height } as unknown as ImageBitmap;
}

function installFakeCanvas(pixel: [number, number, number, number]) {
  const drawImageCalls: unknown[][] = [];

  const fillColors: string[] = [];

  const ctx = {
    imageSmoothingEnabled: false,
    imageSmoothingQuality: "low",
    fillStyle: "",
    fillRect: vi.fn(() => fillColors.push(ctx.fillStyle)),
    drawImage: vi.fn((...args: unknown[]) => drawImageCalls.push(args)),
    getImageData: vi.fn((_x: number, _y: number, w: number, h: number) => {
      const data = new Uint8ClampedArray(w * h * 4);
      for (let i = 0; i < w * h; i++) {
        data[i * 4] = pixel[0];
        data[i * 4 + 1] = pixel[1];
        data[i * 4 + 2] = pixel[2];
        data[i * 4 + 3] = pixel[3];
      }
      return { data } as unknown as ImageData;
    }),
  };

  const canvas = {
    width: 0,
    height: 0,
    getContext: vi.fn(() => ctx),
  };

  vi.spyOn(document, "createElement").mockReturnValue(canvas as unknown as HTMLCanvasElement);

  return { ctx, drawImageCalls, fillColors };
}

describe("preprocess", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("letterboxes a wider-than-tall image and centers it vertically", async () => {
    const { drawImageCalls } = installFakeCanvas([0, 0, 0, 255]);
    const bitmap = createFakeBitmap(2048, 1024);

    const result = await preprocess(bitmap);

    expect(result.newWidth).toBe(1024);
    expect(result.newHeight).toBe(512);
    expect(result.offsetX).toBe(0);
    expect(result.offsetY).toBe(256);
    expect(drawImageCalls[0]).toEqual([bitmap, 0, 256, 1024, 512]);
  });

  test("letterboxes a taller-than-wide image and centers it horizontally", async () => {
    installFakeCanvas([0, 0, 0, 255]);
    const bitmap = createFakeBitmap(512, 1024);

    const result = await preprocess(bitmap);

    expect(result.newWidth).toBe(512);
    expect(result.newHeight).toBe(1024);
    expect(result.offsetX).toBe(256);
    expect(result.offsetY).toBe(0);
  });

  test("fills the letterbox bars with white", async () => {
    const { ctx, fillColors } = installFakeCanvas([0, 0, 0, 255]);
    const bitmap = createFakeBitmap(2048, 1024);

    await preprocess(bitmap);

    expect(fillColors).toEqual(["white"]);
    expect(ctx.fillRect).toHaveBeenCalledWith(0, 0, 1024, 1024);
  });

  test("builds a [1, 3, 1024, 1024] tensor with channels-first normalized RGB", async () => {
    installFakeCanvas([51, 102, 153, 255]);
    const bitmap = createFakeBitmap(1024, 1024);

    const { tensor } = await preprocess(bitmap);

    expect(tensor.dims).toEqual([1, 3, 1024, 1024]);

    const stride = 1024 * 1024;
    const data = tensor.data as Float32Array;
    expect(data[0]).toBeCloseTo((51 - MODEL_CHANNEL_MEAN) / MODEL_CHANNEL_STANDARD_DEVIATION);
    expect(data[stride]).toBeCloseTo((102 - MODEL_CHANNEL_MEAN) / MODEL_CHANNEL_STANDARD_DEVIATION);
    expect(data[stride * 2]).toBeCloseTo((153 - MODEL_CHANNEL_MEAN) / MODEL_CHANNEL_STANDARD_DEVIATION);
  });
});
