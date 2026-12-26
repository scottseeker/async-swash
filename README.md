# Swash

Play it at https://swash.async-arcade.com

A swap-and-match puzzle game for phones and tablets. **It is played upright on a phone and must never ask to be turned**; held sideways it has a layout of its own. Pick a character, drag tiles sideways, line up three, and chain the falls before the stack reaches the top. One player: endless, a two-minute rush, and Chain School.

There are twelve characters. Vex, Axel, Calyx, Kestrel and Sable are there from the start; Rook, Ondine, Ion, Gristle, Lux, Orin and Soren turn up after 2, 4, 7, 10, 14, 18 and 24 finished games (Endless or the rush; lessons do not count). They all play the same. Each one brings their own world, soda colour, music, shout and signature sound. Add `?all` to the address to try everyone. The list is `CAST` in `swash/js/game.js`; the figures are in `swash/js/people.js`.

- `swash/` – the game, deployed as it is. No build step
  - `js/engine.js` – the rules. No drawing in it, and its whole state is plain JSON. It can also drop blocks sent by a rival, which no mode uses now
  - `js/school.js` – the Chain School lessons, each with a solution
  - `js/people.js` – the twelve characters as voxels, built in code
  - `js/models.js` – the grid they are built in, and the blocks
  - `js/voxel.js` – a small WebGL2 renderer for them: cel shading and ink outlines. Block fronts sit exactly on the flat grid, so touch does not depend on the 3D
  - `js/art.js` – the worlds behind them, and flat versions of the characters and blocks for phones without WebGL2
  - `js/sound.js` – the effects, shouts and music, all made in code
  - `js/game.js` – touch, modes, character select, menus and drawing
- `tools/touch.mjs` – plays with real touches on a phone held upright, a phone on its side or a tablet: `node tools/touch.mjs phone` (or `side`, `pad`)
- `tools/check.js` – solves every lesson and looks for broken boards. Runs before each deploy

To add a character: a figure in `people.js`, a flat drawing in `WHO`, colours in `WORLD` and scenery in `PROP` (`art.js`), a line each in `SIG`, `VOICE` and `THEME` (`sound.js`), and a name, one line and the number of finished games they turn up after in `CAST` (`game.js`).

Records are kept in the player's browser only.

## Deploying

Every push or merge to `main` puts the game online (see `.github/workflows/deploy.yml`): the folder `swash/` goes to the Cloudflare Pages project `swash`, which the first run creates. You can also run it by hand from the repo's **Actions** tab.

One-time setup:

1. In GitHub under **Settings > Secrets and variables > Actions**, add `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` (a token with one Account policy: *Cloudflare Pages > Edit*). They are the same two in every game.
2. After the first deploy, in Cloudflare under **Workers & Pages > swash > Custom domains**, add `swash.async-arcade.com`.
