# Sample studio — 3D room planner

An offline, single-file 3D room planner built with Three.js (shipping with a fictional demo studio layout). Open `docs/index.html` (or `room-redesign.html`) directly in any modern browser to move furniture with live clearance gaps, check the **way** from the door, ask for a new layout **idea**, add your **own items** from photos, switch lighting from Day to Evening to Night, and walk inside the room.

![Animated walkthrough of the 3D room planner orbiting the room, switching Day, Evening, and Night lighting, inspecting the Floor plan, generating a new layout idea, and walking inside](docs/images/tour.gif)

**[Watch the full-HD walkthrough (`docs/media/demo.mp4`)](docs/media/demo.mp4)** · **[Open the interactive planner (`docs/index.html`)](docs/index.html)**

![Three.js](https://img.shields.io/badge/Three.js-0.188-1d5263?style=flat-square&logo=threedotjs&logoColor=white)
![esbuild](https://img.shields.io/badge/esbuild-single--file_bundle-f0a92e?style=flat-square&logo=esbuild&logoColor=12323d)
![Built HTML offline](https://img.shields.io/badge/Built_HTML-zero_external_refs-1f9d8a?style=flat-square)
![Tests](https://img.shields.io/badge/Node_tests-5_suites-12323d?style=flat-square)

> Designed for offline use: open [`docs/index.html`](docs/index.html) directly in any modern browser — the built HTML makes zero external network requests.

---

## Use this for your own room or apartment

Want the same offline 3D planner built from photos or videos of your own bedroom, full apartment, studio, office, or balcony? Use either the standalone prompt or the installable cross-agent skill — both guide an agent through visual intake (including `ffmpeg` video keyframes), a short adaptive interview with a confirmed **Space Brief**, the offline single-file Three.js build, and automated + WebGL verification.

### Option 1 — Copy-paste prompt (any AI tool)

Open **[`PROMPT.md`](PROMPT.md)**, click **Copy** on the prompt block, attach your photos/videos (or put them in `data/`), and paste it into Claude Code, Antigravity (AGY), OpenCode, Codex, Gemini, or Cursor. The prompt is completely self-contained.

### Option 2 — Installable cross-agent skill

The reusable skill lives at **[`skill/room-planner/`](skill/room-planner/SKILL.md)** (`SKILL.md`, `INTERVIEW.md`, `ARCHITECTURE.md`) with standard YAML frontmatter and zero agent-specific tool names.

```powershell
# Antigravity (AGY), Codex, and OpenCode (global)
Copy-Item -Recurse "skill\room-planner" "$HOME\.agents\skills\room-planner"

# Claude Code (global)
Copy-Item -Recurse "skill\room-planner" "$HOME\.claude\skills\room-planner"

# Project-local (any repo)
Copy-Item -Recurse "skill\room-planner" ".agents\skills\room-planner"
```

```sh
# macOS / Linux equivalents
cp -r skill/room-planner ~/.agents/skills/room-planner   # AGY, Codex, OpenCode
cp -r skill/room-planner ~/.claude/skills/room-planner   # Claude Code
cp -r skill/room-planner .agents/skills/room-planner     # Project-local
```

---

## What it does

- **Single-file offline bundle** — Three.js, procedural canvas textures, the embedded `Familjen Grotesk` variable font, and the starter layout compile into one ~758 KB HTML file with zero external network requests.
- **Day, Evening, and Night lighting** — Procedural sky views outside the window, shifting sun angles, and warm glowing ceiling and side lamps cast real-time shadows.
- **2D Floor plan with clearance gaps** — Switch to `Floor plan` for wall measurements, door swing arc, and piece labels. Selecting a piece while moving shows amber clearance lines and live gap distances on all four sides.
- **Way reachability checks** — Press `C` (`Check the way`) to flood-fill every 44 cm-wide spot a person can reach from the door. Reachable floor turns green; trapped free floor turns orange; blocked pieces are called out by name.
- **Layout ideas** — Press `L` (`New idea`) to generate an alternate layout where every piece fits, doors and radiator stay clear, and the fridge and tall wardrobe keep their places. Press `Undo` (`Ctrl+Z`) anytime to restore yours.
- **Own item photo cutout** — Drop or paste photos (`Ctrl+V`) to add your own item. Crop it, strip plain backgrounds automatically, pick colours from the image, map side views onto boxy furniture, or paste a JSON part list from Gemini. Prices and shop links stay attached to the item.
- **Real sizes** — Enter measured `Length (L)`, `Width (W)`, and `Height (H)` values in centimetres under **Sizes**; guessed sizes update everywhere and pieces shift only when needed to avoid overlap.
- **Wall colour & print** — Preview painted wall bands (`Petrol`, `Olive`, or a custom colour), print a scaled floor plan table, export a PNG photo (`P`), or save a self-contained `.html` copy with your layout baked in.

---

## Visual showcase

| Day overview | Evening mood | Night mood |
| :---: | :---: | :---: |
| ![3D Day overview with side panel controls](docs/images/day-overview.png) | ![Evening lighting with warm sky and lamps](docs/images/evening-mood.png) | ![Night lighting with glowing pendant and side lamp](docs/images/night-mood.png) |

| Floor plan & live gaps | Arrange mode | Walk inside |
| :---: | :---: | :---: |
| ![2D Floor plan with dimensions, labels, and amber gap measurements](docs/images/plan-view.png) | ![3D move mode showing live gap rulers around the ochre loveseat](docs/images/arrange-mode.png) | ![First-person view from the door across the studio](docs/images/walk-inside.png) |

<details>
<summary>More views: layout idea with way check, and alternate reading-lounge renders</summary>

<br>

| Layout idea + way check (`Check the way`) | Alternate 3D overview | Alternate inside angle |
| :---: | :---: | :---: |
| ![Layout idea with green walkable floor overlay](docs/images/ideas-view.png) | ![Alternate ochre loveseat overview render](docs/images/sofa-overview.png) | ![Alternate ochre loveseat room angle render](docs/images/sofa-room.png) |

</details>

---

## Controls

| Context | Input | Action |
| --- | --- | --- |
| Everywhere | `M` | Start or finish moving furniture |
| Everywhere | `I` | Open the dialog to add your own item |
| Everywhere | `L` | Generate a new layout idea (fridge and tall wardrobe stay) |
| Everywhere | `C` | Toggle `Check the way` reachability overlay |
| Everywhere | `P` | Download a PNG photo of the current view |
| Everywhere | `1` `2` `3` `4` | Switch viewpoint: Room, Other side, Floor plan, Walk inside |
| Everywhere | `Ctrl+Z` | Undo the last layout change |
| Everywhere | `Esc` | Close the selected piece card or exit move mode |
| Everywhere | `?` | Open the keys and mouse reference |
| Moving furniture | `Double-click` | Select a piece and enter move mode |
| Moving furniture | `Arrow keys` | Nudge the selected piece 5 cm on screen |
| Moving furniture | `R` / `Shift+R` | Turn 45° clockwise or counter-clockwise |
| Moving furniture | `Delete` | Take the selected piece out of the room |
| Walking inside | `W` `A` `S` `D` / `Arrow keys` | Walk and turn (with on-screen pad on touch devices) |
| Walking inside | `Mouse` / touch drag | Look around freely |
| Walking inside | `F` | Hold the view still so the mouse can click buttons |

---

## Architecture

All geometry, layout rules, reachability checks, and image cutouts run locally in the browser with pure Node-testable core modules separated from Three.js rendering:

```mermaid
flowchart LR
  subgraph Core["Pure JS Engine (Node-tested)"]
    L["layout.js (Room & pieces)"]
    A["arrange.js (SAT collision & walk)"]
    S["sizes.js (Real L / W / H scaling)"]
    I["ideas.js (Way BFS & layout ideas)"]
    IT["item.js & cutout.js (Own item & alpha cutout)"]
  end

  subgraph View["3D Scene & UI"]
    T["textures.js (Procedural canvas textures)"]
    P["pieces.js, kit.js & added.js (Three.js meshes)"]
    M["main.js & index.html (OrbitControls, UI, localStorage)"]
  end

  subgraph Build["esbuild Single-File Output"]
    F["Familjen Grotesk woff2 + my-room.json"]
    OUT["room-redesign.html & docs/index.html (0 external refs)"]
  end

  L --> A
  L --> S
  A --> I
  IT --> P
  S --> M
  I --> M
  T --> P
  P --> M
  F --> OUT
  M --> OUT
```

### Vocabulary

Terms on screen and in the code follow [`source/GLOSSARY.md`](source/GLOSSARY.md): **Length (L)** runs along the front (or long side of beds, rugs, and mats); **Width (W)** runs front to back; **Height (H)** runs floor to top; a **piece** comes from the room itself; an **own item** is added by you; a **layout** holds every placement and hidden item; an **idea** is generated only on request; and the **way** is the floor reachable from the door.

---

## Build & test

Requires Node.js 20+ (tested on Node 24).

```powershell
cd source
npm test
npm run build:all
npm run lint
```

Or run all checks, builds, and lint in one step with `npm run verify`.

- `npm test` runs all five pure-Node verification suites:
  - `check.mjs` — starter room geometry and sofa placement
  - `check-arrange.mjs` — collision detection, wall snapping, and rotation across thousands of moves
  - `check-sizes.mjs` — real `L / W / H` scaling across tight room configurations
  - `check-added.mjs` — own item validation, upgrades, part lists, and cutout logic
  - `check-ideas.mjs` — layout idea generation, door/radiator clearances, and reachability
- `npm run build:all` writes the standalone `room-redesign.html` and synced copy in `docs/index.html` (`npm run build` updates only `room-redesign.html`).
- `npm run lint` runs syntax checks (`node --check`), pure-Node core isolation checks, DOM-XSS pattern checks, privacy checks, and bundle sync/CSP/OFL-1.1 checks.

---

## Privacy & offline use

- **No server required** — opening `docs/index.html` or `room-redesign.html` works completely offline with zero network calls or analytics.
- **Local storage only** — your layouts, sizes, wall colour, and own items stay in browser `localStorage`, or inside any `.html` backup file created with **Save a copy**.
- **Personal photos excluded** — raw room reference photos and video live locally in `data/` and are excluded by `.gitignore`. All textures in the built HTML (`herringbone parquet`, `ceiling`, `plaster`, `wood`, `Bauhaus geometric rug`, `rattan weave`, `botanical print`, and `sky`) are generated procedurally on HTML5 Canvas; `my-room.json` stores only numeric coordinates for a fictional mockup studio.

---

## License

Project code, prompt, and skill are licensed under the MIT License ([`LICENSE`](LICENSE)). Bundled third-party assets (`Three.js` MIT, `Familjen Grotesk` SIL OFL 1.1) and build tooling (`esbuild` MIT) are listed in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
