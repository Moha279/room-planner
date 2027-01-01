// Metres. x: from left (west) wall, z: from window wall toward the door, r: degrees.
// Pieces are modelled with their front facing +z; r=90 faces +x, r=180 faces the window.
export const ROOM = { W: 4.2, L: 4.8, H: 2.75 };
export const WIN = { x1: 0.7, x2: 2.7, y1: 0.8, y2: 2.25 };
export const RADIATOR = { x1: WIN.x1 + 0.15, x2: WIN.x2 - 0.15, w: 0.12, clear: 0.3 };
export const PILLAR = { x1: 0, x2: 0.42, z1: 4.25, z2: 4.8 };
export const DOOR = { x1: 3.12, x2: 3.98, h: 2.04 };
// Fictional mockup studio layout (default positions for every piece).
export const LAYOUT = {
  bed:       { size: [1.20, 2.00], home: [3.20, 1.15, 270] },
  bedside:   { size: [0.46, 0.46], home: [3.97, 2.04, 270] },
  tall:      { size: [0.80, 0.34], home: [4.03, 2.85, 270] },
  sideboard: { size: [1.20, 0.42], home: [2.46, 4.59, 180] },
  desk:      { size: [1.20, 0.65], home: [0.325, 0.95, 90] },
  chair:     { size: [0.56, 0.56], home: [0.95, 0.95, 270] },
  wardrobe:  { size: [1.40, 0.56], home: [0.28, 2.55, 90] },
  white:     { size: [0.80, 0.56], home: [0.84, 4.52, 180] },
  fridge:    { size: [0.56, 0.58], home: [1.56, 4.51, 180] },
  hamper:    { size: [0.40, 0.40], home: [0.20, 3.60, 90] },
  corner:    { size: [0.50, 0.50], home: [3.95, 0.25, 0] },
  rail:      { size: [0.96, 0.44], home: [2.10, 2.15, 0] },
  sofa:      { size: [1.66, 0.84], home: [2.10, 2.85, 0] }, // waits outside the room until added
  rug:       { size: [1.60, 2.20], home: [2.05, 2.40, 0], flat: true },
  mat:       { size: [0.72, 1.20], home: [2.85, 3.30, 0], flat: true },
};
// Baseline layout for migration and automated tests.
export const OLD = {
  bed: [3.20, 1.15, 270], bedside: [3.97, 2.04, 270], tall: [4.03, 2.85, 270],
  sideboard: [2.46, 4.59, 180], desk: [0.325, 0.95, 90], chair: [0.95, 0.95, 270],
  wardrobe: [0.28, 2.55, 90], white: [0.84, 4.52, 180], fridge: [1.56, 4.51, 180],
  hamper: [0.20, 3.60, 90], corner: [3.95, 0.25, 0], rug: [2.05, 2.40, 0],
};
