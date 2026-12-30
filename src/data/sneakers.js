export const PARTS = ['upper', 'tongue', 'sole', 'laces', '$ logo', 'heel tabs', 'eyelets', 'collar'];

export const COLOURS = ['#111111', '#f4efe4', '#d4af6a', '#b76e79', '#c9ccd3', '#6b1424', '#0f3d32', '#14264a',
  '#7a5230', '#d9c3a0', '#e5383b', '#2457c5', '#5b2a86', '#ee7a22', '#8a8d93', '#f2b8c0'];

// how each finish reacts to light: [roughness, metal, fabric texture]
export const FINISHES = {
  Nappa: [0.45, 0, 0.35],
  Knit: [0.92, 0, 1],
  Suede: [1, 0, 0.7],
  Patent: [0.1, 0.08, 0.1],
  Metallic: [0.28, 0.9, 0.3],
};

export const START_FINISH = ['Nappa', 'Nappa', 'Nappa', 'Knit', 'Metallic', 'Nappa', 'Metallic', 'Nappa'];

export const SIZES = [5, 6, 7, 8, 9, 10, 11, 12];

// one colour for each part, in the same order as PARTS
export const COLOURWAYS = {
  'Noir Or': ['#141414', '#141414', '#f4efe4', '#141414', '#d4af6a', '#141414', '#d4af6a', '#141414'],
  'Ivory Gold': ['#f1ead9', '#f1ead9', '#f4efe4', '#f4efe4', '#d4af6a', '#f1ead9', '#d4af6a', '#d9c3a0'],
  'Bordeaux': ['#6b1424', '#6b1424', '#f4efe4', '#f4efe4', '#d4af6a', '#111111', '#d4af6a', '#111111'],
  'Emerald': ['#0f3d32', '#0f3d32', '#111111', '#d9c3a0', '#d4af6a', '#7a5230', '#d4af6a', '#111111'],
};

export const HEIGHTS = {
  Low: { lift: 0, price: 18999 },
  Mid: { lift: 0.2, price: 21999 },
  High: { lift: 0.42, price: 24999 },
};


// the shoe shapes. sole: thicker or thinner, width: slimmer or wider, spring: how much the toe curves up
export const MODELS = {
  Sovereign: { sole: 0, width: 1, soleWidth: 1, spring: 0, extra: 0 },
  Runner: { sole: 0.55, width: 1.03, soleWidth: 1.1, spring: 0.08, extra: 3000 },
  Court: { sole: -0.38, width: 0.93, soleWidth: 0.93, spring: 0, extra: -1500 },
};