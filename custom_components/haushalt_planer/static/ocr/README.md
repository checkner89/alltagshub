# Text recognition on the device

These files let the browser read receipts and other photos without sending them anywhere. They are unchanged copies from npm and are only loaded when somebody reads a photo.

| File | Package | Licence |
|---|---|---|
| `tesseract.esm.min.js`, `worker.min.js` | tesseract.js 7.0.0 | Apache-2.0 |
| `tesseract-core-simd-lstm.js`, `.wasm` | tesseract.js-core 7.0.0 | Apache-2.0 |
| `deu.traineddata.gz` | @tesseract.js-data/deu 1.0.0 (`4.0.0_best_int`) | Apache-2.0 (Tesseract), package MIT |

The parts bundled in `worker.min.js` keep their own notices: regenerator-runtime (MIT), buffer (MIT), ieee754 (BSD-3-Clause), zlib.js (MIT).
