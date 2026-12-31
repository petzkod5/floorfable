# Where the furniture comes from

`models.json` is made from **Furniture Kit** 1.0 by **Kenney** (www.kenney.nl).

- Downloaded from https://opengameart.org/content/furniture-kit, where Kenney publishes the kit too. File: https://opengameart.org/sites/default/files/kenney_furniturePack.zip, SHA-256 `68afa4e6dc8a53942379fb47f1e84ec735d46b77bb1c1ceb968e245693dde067`.
- Kenney's own page for it: https://kenney.nl/assets/furniture-kit
- Licence: [Creative Commons Zero (CC0 1.0)](http://creativecommons.org/publicdomain/zero/1.0/), stated on the download page and in the kit's `License.txt`. Credit isn't required, but it's deserved.

The models were scaled to real sizes, given new colours and finishes, and packed into one file by `scripts/make-furniture.ts`. `scripts/furniture/recipes.ts` names the models behind each piece. To make it again, unzip the kit and run:

```bash
node scripts/make-furniture.ts <the kit's Models folder>
npm run lint:fix
```

The `fridge` and the `stove` aren't from the kit. They're built in `src/components/stage/appliances`, and their pictures were drawn like those of appliances below.

`pictures` holds one picture of each piece, for the panel and the window of **Add furniture**. `scripts/make-furniture-pictures.ts` draws them from `models.json`, without a browser or a graphics card: it paints the triangles in their own colors, all from the same angle at the front and slightly above, on a transparent background. After a change to `models.json`, make them again:

```bash
node scripts/make-furniture-pictures.ts
```

The pictures that start with `appliance-`, `cabinet-oven`, `cabinet-cooktop`, `cabinet-single-vanity`, `cabinet-double-vanity` and `cabinet-medicine` show the models built in `src/components/stage`. This script can't draw them, because scripts don't import from `src/components`. They were drawn once with the same rasterizer and from the same angle. So were `fitted-shower` and `fitted-tub`, with their glass blended in from a second drawing. The mirror of `cabinet-medicine` is a plain color there.
