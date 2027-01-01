# Room Planner

Offline, single-file 3D room planner built with Three.js and esbuild, shipping with a fictional demo studio layout plus a standalone prompt (`PROMPT.md`) and cross-agent `room-planner` skill. Target users open the compiled HTML directly in a browser with zero network requests.

## Commands
- Install: `cd source && npm install`
- Dev: none (rebuild and open `room-redesign.html` or `docs/index.html` directly in a browser)
- Test: `cd source && npm test`
- Build: `cd source && npm run build:all` (or `npm run build && node build.mjs ../docs/index.html`)
- Lint: `cd source && npm run lint`
- Verify all: `cd source && npm run verify`

## Map
- `source/`: build script (`build.mjs`), 5 pure-Node test suites (`check*.mjs`), starter layout (`my-room.json`), screen vocabulary (`GLOSSARY.md`), and `src/`.
- `source/src/`: pure-Node simulation core (`layout.js`, `arrange.js`, `sizes.js`, `ideas.js`, `item.js`, `cutout.js`) separated from Three.js scene/UI (`textures.js`, `pieces.js`, `kit.js`, `added.js`, `content.js`, `main.js`, `index.html`).
- `docs/`: published offline HTML copy (`index.html`), `.nojekyll`, and synthetic demo media (`images/`, `media/`).
- `skill/room-planner/`: installable cross-agent skill (`SKILL.md`, `INTERVIEW.md`, `ARCHITECTURE.md`).
- `data/`: local-only private room photos/video (gitignored; never commit or embed).

## Conventions
- Keep core simulation modules (`layout.js`, `arrange.js`, `sizes.js`, `ideas.js`, `item.js`, `cutout.js`) free of Three.js and DOM imports so `npm test` runs headless in Node.
- Use metres internally (`x` west→east, `z` window→door, `r` degrees, front facing `+z`) and centimetres in UI/prompts.
- Follow `source/GLOSSARY.md` for screen labels and docs: `Length (L)` along the front (long side for `bed`/`rug`/`mat`), `Width (W)` front-to-back, `Height (H)` floor-to-top; use `piece`, `own item`, `layout`, `idea`, and `way`.
- Generate all built-HTML textures procedurally on HTML5 Canvas; keep `external refs: 0` in `build.mjs` output.
- Build DOM nodes safely with `textContent`/DOM APIs rather than `innerHTML` for any user-supplied or item-list text.

## Gotchas
- `npm run build` updates only `room-redesign.html`; run `node build.mjs ../docs/index.html` too so `docs/index.html` stays byte-identical.
- `source/package.json` sets `"type": "module"` for ESM across `source/` and `source/src/`; root `source/` scripts keep `.mjs`.
- `main.js` captures `document.documentElement.outerHTML` at startup for "Save a copy" and namespaces `localStorage` by `baked.id`; keep `#saved` JSON script formatting intact.
- `source/src/graphify-out/` holds a local AST code graph (gitignored); refresh it after code edits.

## Agent skills

### Issue tracker

GitHub Issues on `Moha279/room-planner` via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context (`source/GLOSSARY.md` + `docs/adr/`). See `docs/agents/domain.md`.

## Working rules
- Change code in small, tested steps; add or update assertions in `source/check*.mjs` for new core behavior and run `cd source && npm test` before finishing.
- Keep private media in `data/` out of git commits, built HTML, and docs.
- Session handoffs live in `.claude/session-summaries/`; when continuing work, read the newest file first.
