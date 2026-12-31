import { mark } from './logo.js';
import { isPersonal } from '../data/personal.js';
import { drawPersonal } from './personal.js';

// The two screens: a retro seven-segment display and a modern smartwatch face.
// Both are drawn on a 1024 by 1024 canvas that covers the square dial.

const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const pad = n => String(n).padStart(2, '0');
const dateText = d => `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;

const brightness = colour => {
  const value = parseInt(colour.slice(1), 16);
  return 0.299 * (value >> 16) + 0.587 * ((value >> 8) & 255) + 0.114 * (value & 255);
};

// which of the seven segments are lit for each digit
const SEGMENTS = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };

function polygon(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

// one seven-segment digit. Unlit segments stay faintly visible, like a real display.
function digit(ctx, value, x, y, w, h, on, off) {
  const t = w * 0.17;
  const gap = t * 0.55;
  const left = x + t / 2;
  const right = x + w - t / 2;
  const mid = y + h / 2;
  const across = yy => [[x + gap + t / 2, yy], [x + gap + t, yy - t / 2], [x + w - gap - t, yy - t / 2], [x + w - gap - t / 2, yy], [x + w - gap - t, yy + t / 2], [x + gap + t, yy + t / 2]];
  const down = (xx, from, to) => [[xx, from + gap + t / 2], [xx + t / 2, from + gap + t], [xx + t / 2, to - gap - t], [xx, to - gap - t / 2], [xx - t / 2, to - gap - t], [xx - t / 2, from + gap + t]];
  const shapes = {
    a: across(y + t / 2), g: across(mid), d: across(y + h - t / 2),
    f: down(left, y, mid), b: down(right, y, mid), e: down(left, mid, y + h), c: down(right, mid, y + h),
  };
  const lit = SEGMENTS[value] || '';
  for (const key of 'abcdefg') {
    const isOn = lit.includes(key);
    ctx.fillStyle = isOn ? on : off;
    ctx.shadowColor = isOn ? on : 'transparent';
    ctx.shadowBlur = isOn ? 16 : 0;
    polygon(ctx, shapes[key]);
  }
  ctx.shadowBlur = 0;
}

function colon(ctx, x, y, h, size, colour, shown) {
  if (!shown) return;
  ctx.fillStyle = colour;
  ctx.shadowColor = colour;
  ctx.shadowBlur = 14;
  ctx.fillRect(x - size / 2, y + h * 0.3 - size / 2, size, size);
  ctx.fillRect(x - size / 2, y + h * 0.7 - size / 2, size, size);
  ctx.shadowBlur = 0;
}

export function paintLCD(ctx, colour, personal, now) {
  const light = brightness(colour) > 150;
  const screen = light ? '#aab89b' : '#090c0a';
  const on = light ? '#1a2116' : '#f0b24a';
  const off = light ? 'rgba(26, 33, 22, 0.09)' : 'rgba(240, 178, 74, 0.08)';

  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, 1024, 1024);
  ctx.translate(512, 512);

  ctx.fillStyle = screen;
  ctx.beginPath();
  ctx.roundRect(-410, -400, 820, 800, 50);
  ctx.fill();
  ctx.strokeStyle = light ? 'rgba(0, 0, 0, 0.35)' : 'rgba(212, 175, 106, 0.4)';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = on;
  ctx.font = '500 46px Jost, sans-serif';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '4px';
  ctx.fillText(dateText(now), 40, -330);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  mark(ctx, -320, -328, 70, on);

  // hours and minutes
  const w = 140;
  const h = 270;
  const gap = 24;
  const hh = pad(now.getHours());
  const mm = pad(now.getMinutes());
  const total = w * 4 + gap * 5 + 70;
  let x = -total / 2;
  const top = -235;
  for (const [i, value] of [...hh, ...mm].entries()) {
    if (i === 2) {
      colon(ctx, x + 35, top, h, 30, on, now.getSeconds() % 2 === 0);
      x += 70 + gap * 2;
    }
    digit(ctx, Number(value), x, top, w, h, on, off);
    x += w + gap;
  }

  // seconds, smaller, and a small label
  const sec = pad(now.getSeconds());
  digit(ctx, Number(sec[0]), 215, 85, 64, 120, on, off);
  digit(ctx, Number(sec[1]), 293, 85, 64, 120, on, off);
  ctx.fillStyle = on;
  ctx.font = '500 34px Jost, sans-serif';
  ctx.textAlign = 'left';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '3px';
  ctx.fillText('CHRONO', -360, 120);
  ctx.fillText('ALARM', -360, 170);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.textAlign = 'center';

  if (isPersonal(personal) && personal.places.dial !== false) {
    drawPersonal(ctx, { ...personal, ink: on }, 0, 310, 600, 80);   // printed in the display's own ink
  } else {
    ctx.font = 'italic 500 50px "Bodoni Moda", serif';
    ctx.fillStyle = on;
    ctx.fillText('Dollar $ign', 0, 310);
  }
}

function ring(ctx, x, y, radius, share, colour) {
  ctx.lineWidth = 17;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * share);
  ctx.stroke();
}

export function paintSmart(ctx, colour, personal, now) {
  const accent = brightness(colour) < 45 ? '#d4af6a' : colour;

  ctx.fillStyle = '#060608';
  ctx.fillRect(0, 0, 1024, 1024);
  const glow = ctx.createRadialGradient(512, 400, 0, 512, 400, 560);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.07)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1024, 1024);
  ctx.translate(512, 512);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accent;
  ctx.font = 'italic 500 50px "Bodoni Moda", serif';
  ctx.fillText('Dollar $ign', 0, -355);

  ctx.font = '500 290px Jost, sans-serif';
  ctx.fillText(`${pad(now.getHours())}:${pad(now.getMinutes())}`, 0, -125);

  ctx.fillStyle = '#f4efe4';
  ctx.font = '500 46px Jost, sans-serif';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '5px';
  ctx.fillText(dateText(now), 0, 55);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

  ring(ctx, -200, 205, 62, 0.74, accent);
  ring(ctx, 0, 205, 62, 0.5, '#f4efe4');
  ring(ctx, 200, 205, 62, 0.9, '#b76e79');
  ctx.fillStyle = 'rgba(244, 239, 228, 0.7)';
  ctx.font = '500 26px Jost, sans-serif';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '3px';
  ctx.fillText('MOVE', -200, 300);
  ctx.fillText('EXERCISE', 0, 300);
  ctx.fillText('STAND', 200, 300);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

  if (isPersonal(personal) && personal.places.dial !== false) {
    drawPersonal(ctx, personal, 0, 395, 520, 70);
  }
}