import { beforeEach, describe, expect, test, vi } from "vitest";

const preprocessMock = vi.fn();
const getInferenceSessionMock = vi.fn();
const postprocessMock = vi.fn();

vi.mock("./preprocess", () => ({
  preprocess: (...args: unknown[]) => preprocessMock(...args),
}));
vi.mock("./session", () => ({
  getInferenceSession: (...args: unknown[]) => getInferenceSessionMock(...args),
}));
vi.mock("./postprocess", () => ({
  postprocess: (...args: unknown[]) => postprocessMock(...args),
}));

import { eraseBg } from "./index";

describe("eraseBg", () => {
  const bitmap = { width: 10, height: 10 };
  const tensor = {};
  const preprocessResult = { tensor, offsetX: 1, offsetY: 2, newWidth: 3, newHeight: 4 };

  beforeEach(() => {
    preprocessMock.mockReset().mockResolvedValue(preprocessResult);
    getInferenceSessionMock.mockReset();
    postprocessMock.mockReset();
    globalThis.createImageBitmap = vi.fn().mockResolvedValue(bitmap) as unknown as typeof createImageBitmap;
  });

  test("runs the full pipeline and returns the postprocessed blob", async () => {
    const mask = { data: new Float32Array(1) };
    getInferenceSessionMock.mockResolvedValue({ run: vi.fn().mockResolvedValue({ output: mask }) });
    const resultBlob = new Blob(["result"]);
    postprocessMock.mockResolvedValue(resultBlob);

    const output = await eraseBg(new Blob(["input"]), { modelUrl: "/custom/model.onnx" });

    expect(getInferenceSessionMock).toHaveBeenCalledWith("/custom/model.onnx");
    expect(postprocessMock).toHaveBeenCalledWith(mask, bitmap, 1, 2, 3, 4);
    expect(output).toBe(resultBlob);
  });

  test("uses the default model URL when none is provided", async () => {
    getInferenceSessionMock.mockResolvedValue({ run: vi.fn().mockResolvedValue({ output: {} }) });
    postprocessMock.mockResolvedValue(new Blob());

    await eraseBg(new Blob());

    expect(getInferenceSessionMock).toHaveBeenCalledWith("/models/model.onnx");
  });

  test("throws when the model output is missing", async () => {
    getInferenceSessionMock.mockResolvedValue({ run: vi.fn().mockResolvedValue({}) });

    await expect(eraseBg(new Blob())).rejects.toThrow("Model output is missing");
  });
});
