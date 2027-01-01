// Metres. x: from left (west) wall, z: from window wall toward the door, r: degrees.
// Pieces are modelled with their front facing +z; r=90 faces +x, r=180 faces the window.
export const ROOM = { W: 3.9, L: 4.4, H: 2.6 };
export const WIN = { x1: 1.1, x2: 2.8, y1: 0.85, y2: 2.15 };
export const RADIATOR = { x1: WIN.x1 + 0.14, x2: WIN.x2 - 0.14, w: 0.13, clear: 0.3 };
export const PILLAR = { x1: 3.55, x2: 3.9, z1: 3.85, z2: 4.4 };
export const DOOR = { x1: 0.12, x2: 0.98, h: 2.02 };
// Fictional starter studio layout (default positions for every piece).
export const LAYOUT = {
  bed:       { size: [1.00, 2.00], home: [1.00, 1.04, 90] },
  bedside:   { size: [0.55, 0.36], home: [0.18, 1.84, 90] },
  tall:      { size: [0.48, 0.40], home: [0.20, 2.40, 90] },
  sideboard: { size: [0.90, 0.44], home: [0.22, 3.16, 90] },
  desk:      { size: [1.10, 0.60], home: [3.33, 0.32, 0] },
  chair:     { size: [0.58, 0.58], home: [3.22, 1.02, 200] },
  wardrobe:  { size: [1.50, 0.48], home: [3.66, 2.65, -90] },
  white:     { size: [0.84, 0.54], home: [3.11, 4.13, 180] },
  fridge:    { size: [0.56, 0.56], home: [2.40, 4.12, 180] },
  hamper:    { size: [0.38, 0.38], home: [3.71, 1.56, 270] },
  corner:    { size: [0.44, 0.44], home: [0.25, 0.25, 0] },
  rail:      { size: [0.96, 0.42], home: [2.52, 1.65, 90] },
  sofa:      { size: [1.76, 0.88], home: [1.95, 2.60, 0] }, // waits outside the room until added
  rug:       { size: [1.30, 1.90], home: [1.95, 2.35, 90], flat: true },
  mat:       { size: [0.70, 1.15], home: [1.55, 2.40, 28], flat: true },
};
// Reference layout for legacy migrations and baseline tests.
export const OLD = { bed: [0.50, 1.48, 180], bedside: [0.18, 2.76, 90], tall: [0.20, 3.275, 90], sideboard: [1.44, 4.18, 180], desk: [3.35, 0.30, 0], chair: [3.35, 0.85, 180], wardrobe: [3.66, 2.65, -90], white: [3.11, 4.13, 180], fridge: [2.40, 4.12, 180], hamper: [3.71, 1.56, 270], corner: [0.25, 0.25, 0], rug: [1.95, 2.15, 0] };
