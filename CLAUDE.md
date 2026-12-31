# Project

A library that removes image backgrounds entirely in the browser, so the image never leaves the user's device. It implements the whole pipeline itself (preparing the image, running the model, applying the mask) instead of wrapping a background-removal package. It's a study project: one image per call is enough, and batches and performance tuning are out of scope.

- **Normalization**: the source of truth is the model's `preprocessor_config.json` on Hugging Face (`imgly/isnet-general-onnx`): mean 128, standard deviation 256.
- **One inference at a time**: ONNX Runtime rejects overlapping `session.run` calls on WebGPU.

# Docs

Update a doc in the same piece of work as the change that affects it.

| Doc | Read it before | Update it when |
|---|---|---|
| `README.md` | Changing the public API or the setup steps | The API, the setup, the limitations, or the stack changes |
| `docs/architecture.md` | Changing the pipeline, the session, or how they connect | A step, the session, or what the tests cover works differently |
| `docs/technical-decisions.md` | Making or changing a technical decision, or proposing a different approach | A decision is made or changed: add an ADR in `docs/adr/`, following the steps there |
| `docs/demo.md` | Working in `demo/` | What the demo does, or how it uses the library, changes |

# Checks

Before calling a change done, run the checks from `.github/workflows/ci-cd.yml`. Use `bun run test`, because `bun test` starts Bun's own runner instead of Vitest.

The tests mock the canvas and ONNX Runtime, so they cannot prove that inference works. After changing the pipeline, the session, or the `onnxruntime-web` version, also run a real image through the real model in a browser, or tell the user that this check is pending.

# Code

Write code a reviewer can read cold: every name and number says what it is without tracing where it came from.

- **Descriptive names** for variables, functions, parameters, and types: `scaledWidth`, `horizontalPadding`, `foregroundProbability`, `pixelIndex`. Spell words out in full; the only short names are `x`/`y` for pixel coordinates.
- **Named constants** for every number with meaning, with a comment saying what it is and, when it isn't obvious, where it comes from: `MODEL_INPUT_SIZE = 1024`, `RGBA_CHANNEL_COUNT = 4`, `MAX_CHANNEL_VALUE = 255`. Literals stay only for 0, 1, and array indices.
- **Formulas as named steps.** Break a formula into intermediate values whose names explain it (`scale` → `scaledWidth` → `horizontalPadding`), and give a domain concept its own function (`normalizeChannelValue`, `maskIndexForPixel`).

This applies to tests too. Code written before these rules (`idx`, `ctx`, bare `1024`) is not a pattern to copy.

# Commits

Commit in small, atomic steps: one logical change per commit (a module with its tests, a bug fix with its regression test), never a whole phase or feature at once. Order the commits by dependency so each one typechecks and passes the tests on its own.

Show the user the full list (message and files of each commit) and wait for approval before committing.

Write messages in [Conventional Commits](https://www.conventionalcommits.org/) format: `type: description` (e.g. `fix: queue concurrent eraseBg calls`, `docs: document model normalization`).
