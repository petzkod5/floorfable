# Where the denoiser comes from

`weights.json` holds the numbers a small neural network needs to take the grain out of a photo. It's `rt_hdr_alb_nrm.tza` from Intel's [Open Image Denoise weights](https://github.com/RenderKit/oidn-weights), written out as base64 text and otherwise unchanged. `node scripts/make-denoiser.ts` downloads it from a fixed version, checks its fingerprint and makes the file again.

It's under the [Apache License 2.0](LICENSE.md). [`oidn-webgpu`](https://github.com/pissang/oidn-webgpu), which runs it on the graphics card, is under the MIT licence.
