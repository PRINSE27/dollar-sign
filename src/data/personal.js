// Personalisation: a name or a drawn signature on a product
export const FONTS = {
  Script: { family: '"Great Vibes", cursive', weight: 400, style: 'normal' },
  Autograph: { family: '"Mrs Saint Delafield", cursive', weight: 400, style: 'normal' },
  Serif: { family: '"Bodoni Moda", serif', weight: 500, style: 'italic' },
  Sans: { family: 'Jost, sans-serif', weight: 500, style: 'normal', spacing: true, caps: true },
};

export const INKS = ['#d4af6a', '#f4efe4', '#111111', '#c9ccd3', '#b76e79'];

export const PERSONAL_PRICE = 1499;
export const MAX_NAME = 14;

export const NO_PERSONAL = { mode: 'off', text: '', font: 'Script', ink: '#d4af6a', strokes: [], places: {} };

// true when there is really something to print
export const isPersonal = p => !!p && (
  (p.mode === 'name' && p.text.trim().length > 0) ||
  (p.mode === 'sign' && p.strokes.length > 0)
);