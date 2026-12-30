import { afterEach, describe, expect, test, vi } from "vitest";
import { postprocess } from "./postprocess";

function createFakeBitmap(width: number, height: number): ImageBitmap {
  return { width, height } as unknown as ImageBitmap;
}

function installFakeCanvas(width: number, height: number, blob: Blob | null) {
  const outData = new Uint8ClampedArray(width * height * 4);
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

  test("rejects when the canvas cannot be converted to a blob", async () => {
    const bitmap = createFakeBitmap(1, 1);
    installFakeCanvas(1, 1, null);

    const maskData = new Float32Array(1024 * 1024);

    await expect(postprocess({ data: maskData } as never, bitmap, 0, 0, 1, 1)).rejects.toThrow(
      "Failed to convert canvas to blob",
    );
  });
});
