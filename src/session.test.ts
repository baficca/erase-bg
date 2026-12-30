import { beforeEach, describe, expect, test, vi } from "vitest";

const createMock = vi.fn();
const releaseMock = vi.fn();

vi.mock("onnxruntime-web", () => ({
  InferenceSession: {
    create: (...args: unknown[]) => createMock(...args),
  },
}));

beforeEach(() => {
  vi.resetModules();
  createMock.mockReset();
  releaseMock.mockReset();
  createMock.mockImplementation(async () => ({ release: releaseMock }));
});

describe("getInferenceSession", () => {
  test("creates a session preferring WebGPU with a WASM fallback", async () => {
    const { getInferenceSession } = await import("./session");

    await getInferenceSession("/models/model.onnx");

    expect(createMock).toHaveBeenCalledWith("/models/model.onnx", {
      executionProviders: ["webgpu", "wasm"],
    });
  });

  test("reuses the cached session for repeated calls with the same URL", async () => {
    const { getInferenceSession } = await import("./session");

    const first = await getInferenceSession("/models/model.onnx");
    const second = await getInferenceSession("/models/model.onnx");

    expect(first).toBe(second);
    expect(createMock).toHaveBeenCalledTimes(1);
  });

  test("releases the previous session and creates a new one when the URL changes", async () => {
    const { getInferenceSession } = await import("./session");

    await getInferenceSession("/models/a.onnx");
    await getInferenceSession("/models/b.onnx");

    expect(releaseMock).toHaveBeenCalledTimes(1);
    expect(createMock).toHaveBeenCalledTimes(2);
  });
});
