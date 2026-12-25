# Fourth look samples (Horizon in Ice approved 2026-12-25, built in 3.41.0)
Horizon, the mix Elie asked for (2026-12-25): Dusk's type, shape and glass, with the sky of First Light, the heat of Forge and the filling tiles of Waterline. Forge, Waterline and First Light, the three earlier directions, are still here. All are drawn on the real app screens. Nothing here is loaded by the live app; the built look is `js-horizon.js`.
- `alive.js` turns the hour, sets logged, rest timer, new best and targets into colors. `alive.css` is the look.
- `sample.js` and `control.js` are only for the sample (private storage, movable clock). The page around the phone (`page.html`), the real data and the fonts are in the project files, folder `fourth-look`, because this repo is public.
- Build: `node docs/samples/alive-look/build.js <data.json> <fonts folder> <out folder>`. Fonts: Archivo (standard axes), Rubik and Schibsted Grotesk from `@fontsource-variable`. Real numbers stay out of this public repo.
- When building it for real: draw the sky on `html::before` and the ground on `body::before`. `body::after` is taken by the Android status bar cover (`html.nx`).
- 2026-12-25: the owner did not like Horizon's orange. `HZ` in `alive.js` now holds four palettes (Berry, Ice, Mint, Moonlight), picked by `AL.pal`. Same idea and motion.
