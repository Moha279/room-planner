# Architecture & Data Reference

Disclosed reference for **Phase 3 (Scaffold & Build)** and **Phase 4 (Verify & Deliver)**.

## 1. Vocabulary (`GLOSSARY.md` convention)

Keep on-screen copy, docs, and code aligned on one exact term per concept:

| Term | Meaning |
| --- | --- |
| **Length (L)** | Size along the front of a piece. For a bed, rug, or mat, the long side. |
| **Width (W)** | Size from the front of a piece to its back. For a bed, rug, or mat, the short side. |
| **Height (H)** | Size from the floor to the top of a piece. |
| **Piece** | Furniture or object present in the real space. |
| **Own item** | Something the user adds themselves (photo cutout, dimensions, optional price/link). |
| **Layout** | Placement of every piece and own item, plus which ones are currently outside the space. |
| **Idea** | An alternate layout generated only when the user asks, keeping fixed pieces anchored. |
| **Way** | Floor area reachable on foot from the entry door. Pieces with no way leading to them are flagged. |

## 2. Two-Layer Module Layout

Separate pure-Node simulation logic from Three.js rendering so every rule is fast and testable without a browser.

```text
<project>/
├── .gitignore                 # Excludes data/, **/node_modules/, **/graphify-out/, *.log, temp captures
├── data/                      # Local user photos/videos (never committed, never bundled)
├── docs/
│   ├── .nojekyll
│   └── index.html             # Single-file offline build (0 external refs)
└── source/
    ├── package.json           # Dependencies: three, esbuild, bundled variable font (@fontsource-variable/*)
    ├── GLOSSARY.md
    ├── my-room.json           # Starter layout JSON baked into HTML as initial default
    ├── build.mjs              # esbuild IIFE bundler + font base64 inline + external-ref counter
    ├── check.mjs              # Starter layout & piece placement check
    ├── check-arrange.mjs      # SAT collision, snapping, rotation & walk check
    ├── check-sizes.mjs        # Real L / W / H scaling across tight configs
    ├── check-added.mjs        # Own item schema validation, upgrades & cutout check
    ├── check-ideas.mjs        # Idea generation, clearances & BFS Way check
    └── src/
        ├── layout.js          # Space shell, rooms/walls/openings, starter LAYOUT & legacy migration
        ├── arrange.js         # OBB SAT hit test, inRoom snap, settle, turned, carry, warnings, walk
        ├── sizes.js           # GUESS bounds, real-size scaling, fit reflow, restore
        ├── ideas.js           # Grid BFS walkable(), cutOff(), 4-side gaps(), scored idea()
        ├── item.js            # Own item TYPES, PLACES, SIDES, part-list schema & valid()
        ├── cutout.js          # Pure pixel RGBA flood-fill background removal, bounds, rim, tones
        ├── textures.js        # Procedural HTML5 Canvas textures (floor, ceiling, plaster, wood, rug, sky)
        ├── pieces.js          # Detailed procedural Three.js meshes for room pieces
        ├── kit.js             # Parametric builder for added own items (sofa, desk, cabinet, shelf, etc.)
        ├── added.js           # Turns own items into 3D meshes, cutout standees, or side-photo boxes
        ├── content.js         # Display names map
        ├── main.js            # OrbitControls, camera views, lighting modes, drag/move UI, localStorage
        └── index.html         # Semantic layout, CSS custom properties, placeholders (__FONT__, __SAVED__, __SCRIPT__)
```

## 3. Data Schema

All internal coordinates and dimensions are **metres**; UI inputs display and accept **centimetres**. Pieces are modelled facing `+z` (`r = 0`), with `r = 90` facing `+x` and `r = 180` facing `-z`.

### Single-room schema (`layout.js` + `my-room.json`)

```json
{
  "layout": {
    "bed": [0.5, 1.53, 180],
    "desk": [3.09, 0.62, 270],
    "chair": [2.44, 0.64, 84],
    "white": [2.71, 4.415, 180],
    "fridge": [2.03, 4.4, 180],
    "rug": [2.29, 3.04, 0],
    "picture": ["W", 1.53, 1.78],
    "away": ["rail", "sofa", "mat"]
  },
  "gift": {
    "name": "Alternate sofa layout",
    "mine": { "sofa": [0.45, 2.05, 90], "away": ["rail", "mat"] },
    "has": []
  }
}
```

- Floor pieces store `[x, z, rotationDegrees]`.
- Wall pieces store `[wallId, distanceAlongWall, centreHeight]`.
- `away` lists pieces currently removed from the room (recoverable under "Not in the room").

### Multi-room apartment / multi-zone extension

When `topology` is `multi-room` or `studio`, replace single `ROOM` constants with a `SPACE` graph while keeping `arrange.js` and `ideas.js` identical in concept:

```json
{
  "space": {
    "unit": "m",
    "height": 2.7,
    "entryDoor": "d_entry",
    "rooms": [
      { "id": "living", "name": "Living", "bounds": [0, 0, 4.2, 5.1], "floor": "wood" },
      { "id": "bedroom", "name": "Bedroom", "bounds": [4.32, 0, 7.72, 4.0], "floor": "wood" },
      { "id": "hall", "name": "Hall", "bounds": [4.32, 4.12, 7.72, 5.1], "floor": "tile" }
    ],
    "walls": [
      { "id": "w_split", "x1": 4.2, "z1": 0, "x2": 4.32, "z2": 5.1, "thickness": 0.12 }
    ],
    "openings": [
      { "id": "d_entry", "kind": "door", "room": "hall", "wall": "S", "span": [6.7, 7.56], "swing": "in-left", "h": 2.0 },
      { "id": "d_bed", "kind": "door", "between": ["hall", "bedroom"], "span": [4.5, 5.3], "swing": "in-right", "h": 2.0 },
      { "id": "w_living", "kind": "window", "room": "living", "wall": "N", "span": [0.9, 2.7], "y1": 0.9, "y2": 2.25 }
    ],
    "fixtures": [
      { "id": "rad_living", "kind": "radiator", "room": "living", "rect": [0.9, 0.0, 2.7, 0.13], "clear": 0.3 }
    ],
    "fixed": ["fridge", "kitchen_line", "white_wardrobe"]
  }
}
```

- Treat interior walls as static rectangles in `arrange.js` collision tests and `ideas.js` BFS obstacles, cutting out doorway openings so walking and `Way` flood-fill flow smoothly between rooms.
- Tag each piece with its current `room` (optional `allowedRooms` for `Ideas` so bathroom fixtures stay in the bathroom while chairs or desks can move freely).
- Hide exterior walls dynamically whenever the camera sits outside the wall normal (`ghost(wallId, hide)`), keeping interior cutaway views unobstructed.

## 4. Single-File `esbuild` Bundler Pattern

`source/build.mjs`:
1. Bundles `src/main.js` via `esbuild` (`bundle: true, minify: true, format: 'iife', write: false, target: 'es2022', legalComments: 'inline'`). Escapes `</script` inside the JS string.
2. Reads the local variable font `.woff2` from `node_modules/@fontsource-variable/*` and base64-encodes it into `@font-face`.
3. Serializes `my-room.json` (escaping `<` as `\u003c`) into `<script id="saved" type="application/json">`.
4. Injects font, saved starter JSON, and bundled JS into `src/index.html` using replacement functions (`() => str`) so `$` patterns inside minified JS are never interpreted.
5. Writes the target path (`process.argv[2]`, e.g. `../docs/index.html`) and prints bundle size plus `(html.match(/(src|href)="https?:/g) || []).length` — assert `0`.

Add an inline `data:image/svg+xml` favicon and OpenGraph meta tags with relative paths (avoid absolute remote URLs).

## 5. Required Interactive Features & Defaults

- **Lighting**: `day`, `evening`, `night` presets adjusting directional sun color/angle/shadows, hemisphere/fill lights, environment intensity, exposure, emissive lamp shades, and procedural window sky canvas.
- **Viewpoints**: Isometric/perspective `Room`, `Other side`, orthographic/top-down `Floor plan` (with room dimensions, door swing arc, and piece labels), and eye-level `Walk inside` (with preset stand spots, wall-sliding collision, mouse/touch look, and touch D-pad).
- **Arrange mode (`M`)**: Floor dragging, 5 cm screen-relative arrow nudges, 45° rotation (`R` / `Shift+R`), wall snapping (`7 cm` threshold), contact highlight frame, and **4-side amber clearance gap rulers** (`gaps(id, spots)`).
- **Way check (`C`)**: BFS flood-fill from entry door across a `5 cm` grid using a `44 cm` person square (configurable for accessibility). Green = reachable, orange = free but cut off; warn by piece name.
- **Idea generator (`L`)**: Places fixed pieces first, places major pieces against valid walls in shuffled order, checks zero collisions, door/radiator clearances, sofa legroom, and BFS reachability, then scores candidate layouts for window daylight near desks and clear walking share.
- **Own item cutout (`I`)**: Drag/drop or `Ctrl+V` paste (up to 6 photos), crop rectangle, flood-fill plain-background removal preserving interior highlights, colour pick, side-photo mapping, optional validated JSON part list (`<= 150` parts, bounded dimensions), price & `https?://` link check.
- **Persistence**: `localStorage` auto-save namespaced per baked copy ID; **Save a copy** emits a fresh `.html` snapshot with current `sizes`, `layout`, `added`, `plans`, and `look` embedded; **Print** formats a scaled SVG floor plan and placement table.

## 6. Verification Suite Design

Run all five checks in Node with zero browser required:

| Script | What it proves |
| --- | --- |
| `check.mjs` | Starter geometry, door/column clearances, default sofa placement |
| `check-arrange.mjs` | Thousands of randomized moves, axis-sliding, wall snaps, 45° rotations, refused overlaps |
| `check-sizes.mjs` | Real `L / W / H` overrides across hundreds of tight configurations without NaN or trapped pieces |
| `check-added.mjs` | Own-item schema validation, legacy upgrades, part-list sanitizer, cutout alpha/bounds/tones |
| `check-ideas.mjs` | Generates distinct valid layouts with 0 failures, preserving fixed pieces and BFS `Way` reachability |

For headless browser verification, serve the built HTML over `127.0.0.1`, enable WebGL (`--enable-webgl --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader` when needed on headless software rendering), assert 0 console/page/404 errors, and visually inspect screenshots across Day, Evening, Night, Floor plan, Arrange mode, Walk inside, and Idea + Way overlay.

## 7. Privacy & Offline Guarantee

- Exclude `data/`, `**/node_modules/`, `**/graphify-out/`, `*.log`, `.DS_Store`, `Thumbs.db`, and temporary capture directories in `.gitignore`.
- Generate all built-in textures (`floor`, `ceiling`, `plaster`, `wood`, `rug`, `art`, `globe`, `sky`) procedurally in `textures.js`.
- Audit source files and built HTML for references to `data/`, camera filenames, or unexpected `data:image` literals (the only `data:image` strings allowed in source/bundle are runtime regex validators for user-uploaded own-item photos).
