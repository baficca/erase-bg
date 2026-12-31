import type { TypedTensor } from "onnxruntime-web";

/** Configuration options for {@link eraseBg}. */
export interface EraseBgConfig {
  /**
   * URL to the ONNX segmentation model.
   *
   * The model must accept a `float32` tensor of shape `[1, 3, 1024, 1024]`
   * (RGB normalized as `(value - 128) / 256`, channels-first) and produce an
   * `output` tensor of the same spatial size containing per-pixel foreground
   * probabilities in [0, 1].
   *
   * Compatible model: https://huggingface.co/imgly/isnet-general-onnx
   *
   * @default '/models/model.onnx'
   */
  modelUrl?: string;
}

/** Internal result returned by {@link preprocess} and consumed by {@link postprocess}. */
export interface PreprocessResult {
  /** Float32 tensor of shape `[1, 3, 1024, 1024]` ready for model inference. */
  tensor: TypedTensor<"float32">;
  /** Horizontal padding (px) added to center the image inside the 1024×1024 canvas. */
  offsetX: number;
  /** Vertical padding (px) added to center the image inside the 1024×1024 canvas. */
  offsetY: number;
  /** Width of the image after letterbox scaling (px). */
  newWidth: number;
  /** Height of the image after letterbox scaling (px). */
  newHeight: number;
}
