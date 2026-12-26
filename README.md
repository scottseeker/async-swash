# Swash

Play it at https://swash.async-arcade.com

A swap-and-match puzzle game for phones. Pick a character, drag tiles sideways, line up three, and chain the falls before the stack reaches the top. One player: endless, a two-minute rush, and Chain School.

There are eight characters: Vex, Rook, Sable, Gristle, Ion, Calyx, Orin and Kestrel. They all play the same. Each one brings their own world, soda colour, music, shout and signature sound.

- `swash/` – the game, deployed as it is. No build step
  - `js/engine.js` – the rules. No drawing in it, and its whole state is plain JSON. It can also drop blocks sent by a rival, which no mode uses now
  - `js/school.js` – the Chain School lessons, each with a solution
  - `js/art.js` – the tiles, the characters and their worlds, all drawn in code
  - `js/sound.js` – the effects, shouts and music, all made in code
  - `js/game.js` – touch, modes, character select, menus and drawing
- `tools/check.js` – solves every lesson and looks for broken boards. Runs before each deploy

To add a character: a drawing in `WHO`, colours in `WORLD` and scenery in `PROP` (`art.js`), a line each in `SIG`, `VOICE` and `THEME` (`sound.js`), and a name and one line in `CAST` (`game.js`).

Records are kept in the player's browser only.

## Deploying

Every push or merge to `main` puts the game online (see `.github/workflows/deploy.yml`): the folder `swash/` goes to the Cloudflare Pages project `swash`, which the first run creates. You can also run it by hand from the repo's **Actions** tab.

One-time setup:

1. In GitHub under **Settings > Secrets and variables > Actions**, add `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` (a token with one Account policy: *Cloudflare Pages > Edit*). They are the same two in every game.
2. After the first deploy, in Cloudflare under **Workers & Pages > swash > Custom domains**, add `swash.async-arcade.com`.
