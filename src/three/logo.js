import * as THREE from 'three';

const S = 'M71 33C69 20 57 17 49 17C37 17 29 24 29 33C29 43 39 46 50 50C62 54 72 58 72 68C72 77 63 83 51 83C40 83 31 78 29 66';
const BARS = 'M44 6V94M56 6V94';

// draw the $ mark on a 2D canvas
export function mark(ctx, cx, cy, size, colour = '#fff') {
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(size / 100, size / 100);
    ctx.strokeStyle = colour;
  ctx.lineCap = 'round';
  ctx.lineWidth = 3.5;
  ctx.stroke(new Path2D(BARS));
  ctx.lineWidth = 11;
  ctx.stroke(new Path2D(S));
  ctx.restore();
}

function texture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  return new THREE.CanvasTexture(canvas);
}

// heel
export const heelLogo = () => texture(256, 256, ctx => mark(ctx, 128, 128, 250));

// sides: a wide slanted $ with two wings on each side
export const sideLogo = () => texture(640, 224, ctx => {
  ctx.save();
  ctx.translate(320, 112);
  ctx.transform(1.3, 0, -0.28, 1, 0, 0);
  mark(ctx, 0, 0, 224);
  ctx.restore();
  ctx.fillStyle = '#fff';
  for (const side of [-1, 1]) {
    for (const [y, length, thick] of [[84, 315, 26], [138, 275, 21]]) {
      const skew = (112 - y) * 0.28;
      const start = 320 + side * 92 + skew;
      ctx.beginPath();
      ctx.moveTo(start, y - thick / 2);
      ctx.lineTo(320 + side * length + skew, y);
      ctx.lineTo(start, y + thick / 2);
      ctx.fill();
    }
  }
});

// sole: the mark and the brand name
export const soleLogo = () => texture(1024, 256, ctx => {
  mark(ctx, 150, 128, 230);
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'middle';
  ctx.font = 'italic 500 104px "Bodoni Moda", serif';
  ctx.fillText('Dollar $ign', 290, 132, 710);
});