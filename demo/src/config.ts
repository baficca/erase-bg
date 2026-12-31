/**
 * fp16 ISNet model, hosted on Hugging Face. Not bundled in this repo —
 * fetched directly from this URL, only once the first file is queued.
 *
 * Pinned to a commit instead of `main`, so that replacing the file on Hugging Face
 * can't change or break the demo without a change in this repository.
 */
export const MODEL_URL =
  "https://huggingface.co/imgly/isnet-general-onnx/resolve/440dea96dd4a3b06bbbf5abec3e26569dd7ec49f/onnx/model_fp16.onnx";
