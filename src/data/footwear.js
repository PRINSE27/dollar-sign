// Slides, sandals and floaters
export const MODELS = {
  Slide: 8999,
  Floater: 11999,
  Sandal: 12999,
  Clog: 10999,
    Mule: 9999,
  Strappy: 13999,
};

// camera angles for the view buttons: [around, up-down]
export const VIEWS = {
  Spin: [0.6, 1.25],
  Top: [0, 0.001],
  Left: [Math.PI, 1.45],
  Right: [0, 1.45],
  Front: [Math.PI / 2, 1.4],
  Heel: [-Math.PI / 2, 1.4],
  Sole: [0, Math.PI - 0.001],
};

export const PARTS = ['sole', 'footbed', 'straps', 'hardware'];

// how each finish reacts to light: [roughness, metal]
export const FINISHES = {
  Matte: [0.85, 0],
  Satin: [0.5, 0],
  Gloss: [0.15, 0.05],
  Metallic: [0.28, 0.9],
};
export const START_FINISH = ['Matte', 'Satin', 'Satin', 'Metallic'];

// one colour for each part, in the same order as PARTS
export const COLOURWAYS = {
  'Noir Or': ['#141414', '#8a5a32', '#141414', '#d4af6a'],
  'Ivory Gold': ['#f1ead9', '#d9c3a0', '#f1ead9', '#d4af6a'],
  'Bordeaux': ['#2a0d14', '#6b1424', '#6b1424', '#d4af6a'],
  'Emerald': ['#111111', '#0f3d32', '#0f3d32', '#d4af6a'],
};