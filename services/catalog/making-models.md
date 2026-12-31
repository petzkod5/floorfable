# Making 3D models on your own computer

This worker makes a 3D model of each queued product with TRELLIS.2 and with Pixal3D, cleans both up and hands them to the catalog as private drafts. [ComfyUI](https://github.com/Comfy-Org/ComfyUI) runs the two AI models. The worker only connects outwards.

**For development only,** until the stores have confirmed that we may make models from their pictures.

## What you need

- Windows or Linux, and an Nvidia card with 16 GB. The highest use we measured was 15.9 GB, so close games and other programs that use the card.
- About 25 GB of disk for ComfyUI and the model files, and Node 22.18 or later.
- A catalog with [3D models switched on](./README.md#3d-models). For development, set `CATALOG_MIRROR_UNCONFIRMED=true` and `CATALOG_MODEL_UNCONFIRMED=true` on the catalog's own worker.

## Install

1. Install ComfyUI **0.37.0**, the version we tried.
   - **Windows:** unpack `ComfyUI_windows_portable_nvidia.7z` from [its release](https://github.com/Comfy-Org/ComfyUI/releases/tag/v0.37.0).
   - **Linux** (follows ComfyUI's own instructions, not tried by us): `git clone --branch v0.37.0 https://github.com/Comfy-Org/ComfyUI`, install [PyTorch](https://pytorch.org/get-started/locally/) for your card in a virtual environment, then `pip install -r requirements.txt`.
2. Put these files from [huggingface.co/Comfy-Org](https://huggingface.co/Comfy-Org) into ComfyUI's `models` folder:

   | Folder | File | From |
   | --- | --- | --- |
   | `diffusion_models` | `trellis_2_int8_convrot.safetensors` | [TRELLIS.2](https://huggingface.co/Comfy-Org/TRELLIS.2/tree/main/diffusion_models) |
   | `diffusion_models` | `pixal3d_int8_convrot.safetensors` | [Pixal3D](https://huggingface.co/Comfy-Org/Pixal3D/tree/main/diffusion_models) |
   | `clip_vision` | `dino_v3_L_naf_fp32.safetensors` | [Pixal3D](https://huggingface.co/Comfy-Org/Pixal3D/tree/main/clip_vision) |
   | `vae` | `trellis_2_shape_vae_bf16.safetensors` | [Pixal3D](https://huggingface.co/Comfy-Org/Pixal3D/tree/main/vae) |
   | `vae` | `trellis_2_texture_vae_bf16.safetensors` | [Pixal3D](https://huggingface.co/Comfy-Org/Pixal3D/tree/main/vae) |
   | `geometry_estimation` | `moge_2_vitl_normal_fp16.safetensors` | [MoGe](https://huggingface.co/Comfy-Org/MoGe/tree/main/geometry_estimation) |
   | `background_removal` | `birefnet.safetensors` | [BiRefNet](https://huggingface.co/Comfy-Org/BiRefNet/tree/main/background_removal) |

3. In `services/catalog`, run `npm ci && npm run build`.

## Run

Start ComfyUI. Keep it on `127.0.0.1`: anyone who reaches it can use your computer.

```bash
# Windows, in ComfyUI_windows_portable
.\python_embeded\python.exe -s ComfyUI\main.py --windows-standalone-build --listen 127.0.0.1 --disable-api-nodes --disable-auto-launch
# Linux, in ComfyUI
python main.py --listen 127.0.0.1 --disable-api-nodes
```

Then start the worker in `services/catalog`:

```bash
# Windows PowerShell
$env:CATALOG_URL = "http://127.0.0.1:4100"; $env:CATALOG_MODEL_TOKEN = "the catalog's model token"; node dist/modeller-main.js
# Linux
CATALOG_URL=http://127.0.0.1:4100 CATALOG_MODEL_TOKEN="the catalog's model token" node dist/modeller-main.js
```

| Setting | |
| --- | --- |
| `CATALOG_URL` | The catalog's API. `http://127.0.0.1:4100` by default. Use `https` or an SSH tunnel for one on another computer, because the token goes with every request. |
| `CATALOG_MODEL_TOKEN` | Required. The same as on the API. |
| `COMFYUI_URL` | `http://127.0.0.1:8188` by default. One worker for each ComfyUI. |
| `MODELLER_BATCH` | How many products to take at a time, 1 to 50 (8). They go through one AI model, then the other. |

Add `--once` to stop when the queue is empty. Count on one to five minutes for each product and AI model.

**Stopping:** press Ctrl+C once and wait. The worker stops ComfyUI's work and gives its unfinished jobs back, and results already handed in stay. If it is killed, its jobs return after 15 minutes and have used up one of their three tries.

**Disk:** ComfyUI keeps each raw model in `output/floorfable`. Empty that folder now and then.

## Making a picked model again

Nothing in Admin replaces a model that was already picked and published. After the worker has changed, line the product up once more in the catalog's database, then run the worker and pick as usual. The old model stays until then:

```sql
INSERT INTO model_jobs (product_id, picture_key, placed, round)
SELECT product_id, picture_key, placed, round + 1 FROM model_jobs
WHERE product_id = 'medley:763114586160' ORDER BY id DESC LIMIT 1;
```

That product is Danu Square Dining Table. Models of it from before the worker straightened square tables stand diagonally.

## What the checks say

A draft's `problems` are hints for the person who picks. **They miss models that are skewed when seen from above,** so always look at the top view.

| Problem | Meaning |
| --- | --- |
| Its proportions changed | The model was stretched by more than 15% to fit the stated size. |
| Options have other proportions | It was fitted to the first option, and others differ by more than 15%. |
| Its outline matches only … | From the photo's side it looks different from the photo. |
| Its surface has holes | More than 1% of its edges are open. |
| It may be lying on its side | It would fit the size if it were tipped over. |
| What stood on its top was removed | A vase or the like was part of the table. A plain patch may be left where it stood. |
| Something rises above its top | The stated height was measured to that thing. If it isn't part of the table, the top is too low. |
| Its top wasn't found | A table without a large flat top, so nothing was looked for on it. |
| It crashed, or can't be read | There are no files to look at. |
