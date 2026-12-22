# Design notes

Code comments aren't allowed in this repo. These are the reasons that names and types can't carry.

## Reading a plan

- **Pictures are resized before they are sent** (`src/server/image.ts`). Claude shrinks anything over 2576 pixels or 4784 tiles, which would shift every position it reports. Each 28 by 28 tile costs one token, so blank borders are cut off too. See [vision coordinates](https://platform.claude.com/docs/en/build-with-claude/vision-coordinates).
- **PDF pages and pictures are drawn on the processor** (`willReadFrequently` and `isOffscreenCanvasSupported: false` in `src/components/studio/document.ts`). The graphics card can give slightly different bytes each time, and then an answer that was already paid for isn't recognised.
- **PDFs are recognised by searching the first 1024 bytes,** because some have stray bytes before the marker.
- **A picture of a single floor is read as it was uploaded,** not from a redrawn copy. If the search for floors fails on a picture, it is still read whole; that also reports what's wrong if Claude can't be reached.
- **Saved readings are keyed by the settings, instructions, schema and picture,** so changing any of them asks Claude again.
- **Uploads from other websites are refused** (`src/server/requests.ts`), because every answer costs money.

## Talking to Claude

- **Only the schema goes to the SDK, not the parser** (`src/server/claude.ts`). With the parser, the SDK throws on cut-off JSON before we can see why Claude stopped.
- **One retry when `stop_reason` is `schema_enforcement_failed`.** Asking again usually works.
- **Haiku has no fallback model** to hand a declined request to, so it is sent without one.
- **The instructions are cached.** Requests within five minutes of each other share them at a discount.
- **Prices** in `src/server/claude-cost.ts` are dollars per million tokens, from the [pricing page](https://platform.claude.com/docs/en/about-claude/pricing).

## Building the model

- **Positions** are metres on the floor: x runs right and z runs down the page.
- **Walls within 3 degrees of square are squared up,** since they are almost always meant to be.
- **The scale comes from the longest printed measurements.** Room sizes may run between wall faces or wall middles, and across a small room that difference is large.
- **Walls traced in pieces are joined across an opening,** because otherwise the opening has no wall to sit in.
- **Wall ends move only along their own line** when corners are closed, so walls stay straight.
- **The roof covers everything the outside walls enclose,** not just the named rooms, which would leave holes over stairs and cupboards. It stops short of the outer faces, because an overhang would shade them like eaves the home may not have.
- **Walking moves in hops of 5 cm,** so a slow frame can't carry anyone through a thin wall. When the starting view is chosen, a direction with nothing in the way for 15 m is skipped: it looks out through a doorway.

## Sunlight

- **The sun's position** uses the low-precision formulas of the Astronomical Almanac, good to about 0.01 degrees until 2050.
- **The horizon is at -0.833 degrees,** because of the sun's size and the way air bends light.
- **A day's clock offset is worked out twice.** The first pass can land on the wrong side of a clock change; the second can't.
- **The first city listed for a time zone** in `src/lib/places.ts` is the one guessed for a computer set to that zone.
- **Shared locations are rounded to a tenth of a degree.** That moves the sun by nothing you could see and doesn't pin down a home.
- **Clock formatters are kept** (`src/lib/sun.ts`). Making one is slow, and playing the day needs several for every frame.

## Drawing the home

- **Frames are only drawn when something changes.** Anything that starts a movement calls `invalidate()` to ask for the first one, and `Walker` asks for the next while a key is held.
- **The first step after standing still counts as one ordinary frame.** The time since the last frame covers the whole pause and would make you jump. Taking no step would lose a quick tap.
- **Shadows are only redrawn when `Sunlight` renders.** They depend on the sun and the home, not on where you look from, and drawing them for every frame of a walk doubled its cost.
- **The browser can take the graphics card away,** for example during sleep. Nothing else asks for a frame or for shadows once it's back, so `useContextRestored` does.
- **All solid walls are one shape** (`src/components/stage/wall-geometry.ts`). As separate blocks with a material per side they took hundreds of draws. Corners 8 to 11 of a three.js box are its top side.
- **Window panes stay separate,** so the ones further away are drawn first and show through the nearer ones.

## Materials

- **Every material starts with single-dot pictures.** Swapping one picture for another needs no new shader, so nothing is recompiled when the real ones arrive.
- **The dot has the true picture's scale.** The shader places the bumps by the colour picture's scale, so bumps that arrive first, or alone, would otherwise show at the wrong size.
- **Pictures are tinted to the plain colour** using the average that `scripts/make-materials.ts` prints, so the home keeps its brightness when they arrive.
- **Walls are tinted white,** because their corners carry their own colours. The plain colour of `plaster` only sets the ceilings.
- **Failed downloads are forgotten,** so the next home tries again. Until then the plain colours or the even light stay.
- **Pictures are unpacked before they are used,** off the main thread, so their first frame isn't held up.
- **Texture positions are in metres,** from each corner's place in the home and not from its block. Boards are the same width in every room and run on through doorways, and plaster runs unbroken around doors and windows.
- **The shader hides that a picture repeats** (`src/components/stage/surface-shader.ts`). Boards and tiles are swapped by whole pieces, which leaves the joints where they are. Concrete fades between random parts of the picture.
- **The shader takes its slopes from the unbroken position.** The jump from one board to the next would otherwise pick a tiny version of the picture and draw a line.
- **What varies is set with defines,** which three.js uses to tell shaders apart, so materials that need different code never share one.
- **The picture of a room and the sky share the light** (`src/components/stage/room-light.ts`). Together they're as bright as the sky alone, so the picture never lights up a night or washes out the sun. The picture's light averages 1 from every direction, and a surface gathers pi times that.
- **Scans are shifted so every board and tile starts at the edge** (`scripts/materials/surface.ts`), which lets the shader deal them out one by one. The joints are in pixels of the 2048-pixel original. The tile's contrast is softened, because weathered stone looks patchy as a clean indoor tile.
- **Rows near the top and bottom of the room's picture count for less,** because they cover less of the room.
- **An `.hdr` pixel is three colours sharing one exponent.** Its rows are packed by turning a run of equal bytes into a count and one byte.
