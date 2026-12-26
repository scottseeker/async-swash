# Swash

Play it at https://swash.async-arcade.com

A swap-and-match puzzle game for phones. Drag tidepool creatures sideways, line up three, and chain the falls before the stack reaches the top. One player: six rivals, endless, a two-minute rush, and Chain School.

- `swash/` – the game, deployed as it is. No build step
  - `js/engine.js` – the rules. No drawing in it, and its whole state is plain JSON
  - `js/school.js` – the Chain School lessons, each with a solution
  - `js/art.js`, `js/sound.js` – all pictures, sounds and music are made in code
  - `js/game.js` – touch, modes, rivals, menus and drawing
- `tools/check.js` – solves every lesson and looks for broken boards. Runs before each deploy
- `tools/rivals.js` – how hard each rival is for a beginner, a steady and a skilled player

Records are kept in the player's browser only.

## Deploying

Every push or merge to `main` puts the game online (see `.github/workflows/deploy.yml`): the folder `swash/` goes to the Cloudflare Pages project `swash`, which the first run creates. You can also run it by hand from the repo's **Actions** tab.

One-time setup:

1. In GitHub under **Settings > Secrets and variables > Actions**, add `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` (a token with one Account policy: *Cloudflare Pages > Edit*). They are the same two in every game.
2. After the first deploy, in Cloudflare under **Workers & Pages > swash > Custom domains**, add `swash.async-arcade.com`.
