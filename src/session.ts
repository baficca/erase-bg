import * as ort from "onnxruntime-web";

// Module-level singleton — the ONNX runtime session is expensive to create and
// safe to reuse across calls because inference is stateless.
let session: ort.InferenceSession | null = null;
let sessionUrl: string | null = null;

/**
 * Returns a lazily-created, module-level {@link ort.InferenceSession} for the
 * given model URL.
 *
 * The session is created on the first call and reused on subsequent calls, so
 * the model is only downloaded and compiled once per page load. If called with
 * a different modelUrl than the cached session, the existing session is closed
 * and a new one is created. WebGPU is preferred for hardware-accelerated
 * inference; WASM is used as a fallback.
 *
 * @param modelUrl - URL to the ONNX model file.
 * @returns A ready-to-use ONNX inference session.
 */
export async function getInferenceSession(modelUrl: string): Promise<ort.InferenceSession> {
  if (session && sessionUrl === modelUrl) return session;

  if (session) {
    await session.release();
    session = null;
    sessionUrl = null;
  }

  session = await ort.InferenceSession.create(modelUrl, {
    executionProviders: ["webgpu", "wasm"],
  });
  sessionUrl = modelUrl;

  return session;
}
