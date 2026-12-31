# Interview & Calibration Reference

Disclosed reference for **Phase 1 (Visual Intake & Calibration)** and **Phase 2 (Adaptive User Interview)**. Read only the branch section that matches the user's space.

## 1. Video Keyframe Extraction (`ffmpeg`)

Extract 1–2 frames per second into a temporary directory outside the project repo, then inspect sharp, unblurred frames spanning every wall and doorway.

**Windows PowerShell:**

```powershell
$tmpDir = Join-Path $env:TEMP ("room-keyframes-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Force $tmpDir | Out-Null
ffmpeg -hide_banner -loglevel error -i "data\walkthrough.mp4" -vf "fps=1.5,scale=1280:-1" "$tmpDir\frame_%03d.jpg"
```

**macOS / Linux:**

```sh
TMPDIR="$(mktemp -d)"
ffmpeg -hide_banner -loglevel error -i "data/walkthrough.mp4" -vf "fps=1.5,scale=1280:-1" "$TMPDIR/frame_%03d.jpg"
```

Keep file paths quoted, and delete only that created temporary folder once the intake inventory is complete (`Remove-Item -Recurse -Force $tmpDir` on PowerShell, or `rm -rf -- "$TMPDIR"` on macOS/Linux). Keep the original video untouched inside `data/`.

## 2. Scale Calibration Anchors

Cross-check at least two anchors per room before recording `guessed` sizes. Record the exact anchor used so Phase 2 asks only for uncertain dimensions.

| Visible object | Typical real-world size (cm) | Useful for calibrating |
| --- | --- | --- |
| Interior door leaf | W 75–90 × H 198–205 | Room height, wall length, clearance arc |
| Power outlet / light switch | H 30 (outlet) / H 105 (switch) above floor | Wall segments, desk/sideboard heights |
| Single / EU queen bed mattress | L 200 × W 90 / 140 / 160 | Bedroom floor area |
| Work desk surface | H 72–76 × W 60–80 | Study corners, chair clearance |
| Kitchen counter | H 85–92 × W 60 | Galley widths, appliance gaps |
| Floor / ceramic tiles | Square 30, 45, or 60 | Fast grid counting across walls |
| Panel radiator | H 55–65, stands 10–15 off wall | Window wall clearances (keep 30 cm free) |
| Standard brick / plank strip | Plank W 12–20 | Quick cross-check between photos |

## 3. Adaptive Question Rules

- Ask **1–2 concise rounds** of 5–8 grouped questions; fold answers into the Space Brief before asking follow-ups.
- Skip every question already answered by a photo, floor plan sketch, or earlier message.
- Lead with concrete guesses ("Looks like ~3.9 × 4.4 m with the door swinging inward on the bottom wall — close?") so the user can confirm quickly instead of measuring from scratch.

## 4. Branch-Specific Question Banks

### Branch A — Single room (bedroom, living room, nursery)

- **Confirm shell**: Wall `L × W`, ceiling `H`, chimney/column bump-outs, window sill height, and inward vs outward door swing.
- **Immovable pieces**: Which items must stay pinned (fridge on a socket, heavy wardrobe, radiator clearance zone, built-in shelving)?
- **Goal**: Everyday comfort, fitting a new large piece (sofa, larger bed, desk), guests/sleeping change, or decluttering?
- **Keep / swap / remove**: Anything ready to move out of the room (shown under "Not in the room") or waiting to be added?
- **Lighting & walls**: Desired Day/Evening/Night fixtures (pendant, floor lamp, desk lamp) and any wall paint colour bands to preview?
- **Privacy**: Keep raw photos excluded in `data/` with procedural textures only, or are any non-personal textures meant to be included?

### Branch B — Full apartment / multi-room

- **Room list & connections**: Which rooms and hallways are in scope, and how do they connect (doorway widths, swing directions, open arches, steps)?
- **Per-room function**: Which zone serves sleeping, working, dining, living, laundry, or storage — and can functions swap rooms?
- **Wet & utility walls**: Where are plumbing walls, electrical panels, kitchen extractor ducts, boilers, or radiators that cannot move?
- **Circulation spine**: Main entry door and highest-traffic path(s) the `Way` check must keep clear (e.g., entry → kitchen → living, bedroom → bathroom).
- **Fixed vs movable inventory**: Built-ins/appliances to pin vs freestanding pieces allowed to move between rooms during `Idea` generation.
- **Shared style & flooring**: Same flooring across rooms or zone changes (wood, tile, rug boundaries)? Paint schemes per room?

### Branch C — Studio / office / workspace

- **Zoning**: Acoustic/visual separation between work desk(s), calls/backdrop wall, lounge/sleeping zone, and storage.
- **Daylight & glare**: Primary monitor wall(s) relative to windows so `Idea` scoring avoids direct glare.
- **Power & cables**: Outlet clusters, ethernet drops, and standing-desk clearance height/depth ranges.
- **Capacity & clearances**: Number of seated people, wheelchair or walkway width requirement (default 44 cm minimum, raise to 80–90 cm for accessible paths), and filing/equipment doors.
- **Acoustic & lighting mood**: Task lamps, overhead panels, evening video-call warm lighting.

### Branch D — Balcony / patio / custom space

- **Boundary type**: Solid parapet wall, glass balustrade, open railing, pergola columns, or sloped roof overhang (with min/max ceiling `H`).
- **Drainage & threshold**: Sliding/French door clearance and floor drain/slope areas to leave accessible.
- **Sun orientation**: Cardinal direction (N/E/S/W) to tune Day/Evening sun angle and shade ideas.
- **Weight & weather**: Heavy planters/grills pinned near structural walls; weather-resistant movable seating vs seasonal pieces.
- **Access & clearance**: Unobstructed emergency exit or railing access zone for the `Way` check.

## 5. Space Brief Confirmation Template

Present this compact summary before writing code. Wait for explicit confirmation or corrections.

```markdown
### Space Brief (confirm before build)

- **Topology**: <single room | multi-room apartment | studio/office | balcony/custom>
- **Dimensions (`L × W × H`, cm)**:
  - <Room name>: <val> × <val> × <val> (`measured` / `guessed`)
- **Openings & fixtures**:
  - Windows: <wall, start–end, sill–top>
  - Doors: <wall, hinge side, width, swing inward/outward>
  - Fixed obstacles: <columns, radiators + 30 cm clear zone, counters, plumbing>
- **Pieces (`L × W × H`, cm)**:
  - Keep in room: <name, size, tag>
  - Fixed / pinned in `Ideas`: <list>
  - Start outside room ("Not in the room"): <list or none>
  - Wish-list / `Own items` to add later: <list or none>
- **Walking rule (`Way`)**: Minimum <44 cm | 80 cm | custom> clear path from <entry door>.
- **Lighting & paint**: Day / Evening / Night; lamps at <locations>; paint swatches <list>.
- **Output & privacy**: Single-file offline HTML at `<path>`; raw media stays in `data/` (`.gitignore`d, zero embedded personal photos).
```
