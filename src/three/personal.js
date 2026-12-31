import '@fontsource/great-vibes/400.css';
import '@fontsource/mrs-saint-delafield/400.css';
import { FONTS } from '../data/personal.js';

// the fonts load in the background. fontsReady() tells the 3D code when to repaint.
let ready = false;
Promise.all([
  document.fonts.load('48px "Great Vibes"'),
  document.fonts.load('48px "Mrs Saint Delafield"'),
  document.fonts.load('italic 500 48px "Bodoni Moda"'),
  document.fonts.load('500 48px Jost'),
]).catch(() => {}).then(() => { ready = true; });
export const fontsReady = () => ready;

// Draws the name or the signature, centred at (x, y) and fitted inside w by h
export function drawPersonal(ctx, p, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = p.ink;
  ctx.strokeStyle = p.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (p.mode === 'name') {
    const font = FONTS[p.font] || FONTS.Script;
    const text = font.caps ? p.text.toUpperCase() : p.text;
    const set = size => {
      ctx.font = `${font.style} ${font.weight} ${size}px ${font.family}`;
      if ('letterSpacing' in ctx) ctx.letterSpacing = font.spacing ? `${size * 0.14}px` : '0px';
    };
    let size = h;
    set(size);
    const width = ctx.measureText(text).width;
    if (width > w) { size = size * w / width; set(size); }
    ctx.fillText(text, x, y + size * 0.04);
  }

  if (p.mode === 'sign' && p.strokes.length) {
    // the pad is three times wider than it is tall
    const strokes = p.strokes.map(stroke => stroke.map(([px, py]) => [px * 3, py]));
    const all = strokes.flat();
    const minX = Math.min(...all.map(q => q[0]));
    const maxX = Math.max(...all.map(q => q[0]));
    const minY = Math.min(...all.map(q => q[1]));
    const maxY = Math.max(...all.map(q => q[1]));
    const scale = Math.min(w / Math.max(maxX - minX, 0.15), h / Math.max(maxY - minY, 0.15));
    const at = ([px, py]) => [x + (px - (minX + maxX) / 2) * scale, y + (py - (minY + maxY) / 2) * scale];

    ctx.lineWidth = Math.max(2, h * 0.07);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const stroke of strokes) {
      const points = stroke.map(at);
      ctx.beginPath();
      if (points.length === 1) {
        ctx.arc(points[0][0], points[0][1], ctx.lineWidth / 2, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      ctx.moveTo(...points[0]);
      for (let i = 1; i < points.length - 1; i++) {   // smooth the line
        const mid = [(points[i][0] + points[i + 1][0]) / 2, (points[i][1] + points[i + 1][1]) / 2];
        ctx.quadraticCurveTo(points[i][0], points[i][1], mid[0], mid[1]);
      }
      ctx.lineTo(...points.at(-1));
      ctx.stroke();
    }
  }
  ctx.restore();
}