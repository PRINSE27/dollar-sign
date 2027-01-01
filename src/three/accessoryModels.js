import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mark } from './logo.js';
import { FINISHES } from '../data/footwear.js';
import { NO_PERSONAL, isPersonal } from '../data/personal.js';
import { drawPersonal, fontsReady } from './personal.js';

const TAU = Math.PI * 2;

// ---------- small helpers shared by caps, belts and wallets ----------

function paintable(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return { canvas, ctx: canvas.getContext('2d'), map };
}

const material = (extra = {}) => new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.7, metalness: 0, side: THREE.DoubleSide, ...extra });

// a lighter (+) or darker (-) version of a colour
function tone(hex, amount) {
  const colour = new THREE.Color(hex);
  colour.lerp(new THREE.Color(amount < 0 ? '#000000' : '#ffffff'), Math.abs(amount));
  return '#' + colour.getHexString();
}

// points spread evenly along a smooth curve
function curve(points, count) {
  const path = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)));
  return path.getSpacedPoints(count).map(p => new THREE.Vector2(p.x, p.y));
}

// a little fixed noise, so cloth and leather are not perfectly flat
function grain(ctx, width, height, amount, size = 2) {
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < (width * height) / 60; i++) {
    ctx.fillStyle = random() > 0.5 ? `rgba(255,255,255,${amount})` : `rgba(0,0,0,${amount})`;
    ctx.fillRect(random() * width, random() * height, size, size);
  }
}

function applyFinish(mat, finish, speed) {
  const [roughness, metalness] = FINISHES[finish] || FINISHES.Satin;
  mat.roughness += (roughness - mat.roughness) * speed;
  mat.metalness += (metalness - mat.metalness) * speed;
}

// a thin curved slab, like a brim. pointAt(s, t) gives a point on the top face:
// s runs from the inside to the outside, t runs along. The top is group 0, the rest group 1.
function slab(pointAt, rows, cols, thick) {
  const position = [];
  const uv = [];
  for (const drop of [0, -thick]) {
    for (let j = 0; j <= cols; j++) {
      for (let i = 0; i <= rows; i++) {
        const [x, y, z] = pointAt(i / rows, j / cols);
        position.push(x, y + drop, z);
        uv.push(j / cols, i / rows);
      }
    }
  }
  const count = (rows + 1) * (cols + 1);
  const at = (layer, i, j) => layer * count + j * (rows + 1) + i;
  const top = [];
  const rest = [];
  for (let j = 0; j < cols; j++) {
    for (let i = 0; i < rows; i++) {
      top.push(at(0, i, j), at(0, i, j + 1), at(0, i + 1, j), at(0, i + 1, j), at(0, i, j + 1), at(0, i + 1, j + 1));
      rest.push(at(1, i, j), at(1, i + 1, j), at(1, i, j + 1), at(1, i + 1, j), at(1, i + 1, j + 1), at(1, i, j + 1));
    }
    rest.push(at(0, rows, j), at(1, rows, j), at(0, rows, j + 1), at(0, rows, j + 1), at(1, rows, j), at(1, rows, j + 1));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex([...top, ...rest]);
  geometry.addGroup(0, top.length, 0);
  geometry.addGroup(top.length, rest.length, 1);
  geometry.computeVertexNormals();
  // make sure the top faces up
  if (geometry.attributes.normal.getY(at(0, rows >> 1, cols >> 1)) < 0) {
    const index = geometry.index.array;
    for (let k = 0; k < index.length; k += 3) { const a = index[k + 1]; index[k + 1] = index[k + 2]; index[k + 2] = a; }
    geometry.computeVertexNormals();
  }
  return geometry;
}

// The side of a hat or cap is painted on one canvas. A surface knows where a height on the hat lands on
// the canvas, so a logo can be drawn at the right size. points run from the bottom to the top: (radius, height)
function surface(points, width, height) {
  const last = points.length - 1;
  return {
    // u: how far around (0 to 1), y: how high on the hat. draw() works in centimetres (100 per unit).
    place(ctx, u, y, draw) {
      let j = 0;
      points.forEach((p, k) => { if (Math.abs(p.y - y) < Math.abs(points[j].y - y)) j = k; });
      const p = points[j];
      const q = points[Math.min(j + 1, last)].clone().sub(points[Math.max(j - 1, 0)]);
      const run = Math.max(q.length() / (j === 0 || j === last ? 1 : 2), 0.001);
      ctx.save();
      ctx.translate(u * width, (1 - j / last) * height);
      ctx.scale(width / (TAU * Math.max(p.x, 0.08)) / 100, (height / last) / run / 100);
      draw(ctx);
      ctx.restore();
    },
  };
}

// ---------- caps and hats ----------

// h: how tall the crown is, bend: how much the brim curves down, reach: how far the brim sticks out
const CAPS = {
  Baseball: { type: 'cap', h: 0.9, bend: 0.3, reach: 0.95 },
  Snapback: { type: 'cap', h: 0.98, bend: 0.04, reach: 0.95, strap: true },
  Dad: { type: 'cap', h: 0.74, bend: 0.36, reach: 0.85, strap: true },
  Bucket: { type: 'bucket' },
  'Sun hat': { type: 'sun' },
  Beanie: { type: 'beanie' },
};

const FRONT_DOME = 0.25;    // where the front is on a sphere's canvas
const FRONT_ROUND = 0;      // and on a lathe's canvas

export function createCap() {
  const root = new THREE.Group();
  const crownMat = material({ roughness: 0.85 });
  const brimMat = material({ roughness: 0.8 });
  const underMat = material({ roughness: 0.9 });
  const trimMat = material({ roughness: 0.4, metalness: 0.6 });
  const crownTex = paintable(2048, 1024);
  const brimTex = paintable(1024, 256);
  crownMat.map = crownTex.map;
  brimMat.map = brimTex.map;
  const holeMat = new THREE.MeshStandardMaterial({ color: '#050505', roughness: 0.9 });

  let info = null;
  let surf = null;
  let frontU = FRONT_DOME;
  const parts = [];
  const add = (geometry, mat, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(x, y, z);
    root.add(mesh);
    parts.push(mesh);
    return mesh;
  };

  const brimPoint = (reach, bend) => (s, t) => {
    const a = Math.PI * t;
    const sn = Math.sin(a);
    const cs = Math.cos(a);
    const x0 = cs * 0.96;
    const z0 = sn;
    const x1 = cs * (1 + 0.16 * sn);
    const z1 = sn + reach * Math.pow(sn, 0.85);
    return [x0 + (x1 - x0) * s, -bend * Math.pow(s, 1.6) * (0.3 + 0.7 * sn), z0 + (z1 - z0) * s];
  };
  const roundBrim = (inner, outer, drop, y0) => (s, t) => {
    const a = TAU * t;
    const r = inner + (outer - inner) * s;
    return [r * Math.sin(a), y0 - drop * Math.pow(s, 1.7), r * Math.cos(a)];
  };

  function build(name) {
    parts.forEach(mesh => { root.remove(mesh); mesh.geometry.dispose(); });
    parts.length = 0;
    info = CAPS[name];

    if (info.type === 'cap') {
      const dome = new THREE.SphereGeometry(1, 96, 48, 0, TAU, 0, Math.PI / 2);
      add(dome, crownMat).scale.set(1, info.h, 1.05);
      const points = [];
      for (let j = 0; j <= 48; j++) { const a = (Math.PI / 2) * (1 - j / 48); points.push(new THREE.Vector2(Math.sin(a) * 1.025, info.h * Math.cos(a))); }
      surf = surface(points, 2048, 1024);
      frontU = FRONT_DOME;
      add(slab(brimPoint(info.reach, info.bend), 14, 64, 0.035), [brimMat, underMat]);
      const band = add(new THREE.TorusGeometry(1, 0.016, 12, 96), trimMat, 0, 0.005, 0);
      band.rotation.x = Math.PI / 2;
      band.scale.set(1, 1.05, 1);
      add(new THREE.SphereGeometry(0.075, 24, 12), trimMat, 0, info.h + 0.005, 0).scale.y = 0.6;
      for (let k = 0; k < 6; k++) {         // six little eyelets, one on each seam
        const phi = TAU * (0.25 + 1 / 12 + k / 6);
        const a = 0.55;
        add(new THREE.SphereGeometry(0.022, 12, 8), trimMat, -Math.cos(phi) * Math.sin(a), info.h * Math.cos(a), Math.sin(phi) * Math.sin(a) * 1.05).scale.multiplyScalar(1);
      }
      if (info.strap) {                     // the adjustable strap at the back
        add(new THREE.BoxGeometry(0.62, 0.09, 0.025), trimMat, 0, 0.2, -1.03);
        for (const x of [-0.18, 0, 0.18]) add(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 10), holeMat, x, 0.2, -1.035).rotation.x = Math.PI / 2;
      }
    }

    if (info.type === 'bucket' || info.type === 'sun') {
      const sun = info.type === 'sun';
      const top = sun ? 0.58 : 0.9;
      const bottom = sun ? 0.82 : 0.93;
      const shape = sun
        ? [[bottom, 0], [0.8, 0.25], [0.74, 0.5], [0.6, top], [0.3, top + 0.04], [0, top + 0.05]]
        : [[bottom, 0], [0.87, 0.3], [0.8, 0.62], [0.7, 0.82], [0.5, top], [0.25, top + 0.02], [0, top + 0.02]];
      const points = curve(shape, 48);
      add(new THREE.LatheGeometry(points, 96), crownMat);
      surf = surface(points, 2048, 1024);
      frontU = FRONT_ROUND;
      add(slab(roundBrim(bottom - 0.02, sun ? 2.5 : 1.75, sun ? 0.5 : 0.2, -0.01), 16, 96, 0.03), [brimMat, underMat]);
      if (sun) {                            // a ribbon round the crown
        add(new THREE.CylinderGeometry(0.815, 0.835, 0.17, 96, 1, true), trimMat, 0, 0.12, 0);
      } else {                              // two metal eyelets on each side
        for (const side of [-1, 1]) for (const y of [0.42, 0.52]) {
          add(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 14), trimMat, side * 0.85, y, 0).rotation.z = Math.PI / 2;
        }
      }
    }

    if (info.type === 'beanie') {
      const dome = new THREE.SphereGeometry(1, 96, 48, 0, TAU, 0, Math.PI / 2);
      add(dome, crownMat, 0, 0.35, 0).scale.set(0.97, 1.05, 0.97);
      const points = [];
      for (let j = 0; j <= 48; j++) { const a = (Math.PI / 2) * (1 - j / 48); points.push(new THREE.Vector2(Math.sin(a) * 0.97, 0.35 + 1.05 * Math.cos(a))); }
      surf = surface(points, 2048, 1024);
      frontU = FRONT_DOME;
      // the folded cuff
      add(new THREE.CylinderGeometry(1, 0.98, 0.5, 96, 1, true), brimMat, 0, 0.27, 0);
      const lip = add(new THREE.TorusGeometry(0.995, 0.035, 12, 96), brimMat, 0, 0.52, 0);
      lip.rotation.x = Math.PI / 2;
      add(new THREE.SphereGeometry(0.14, 24, 16), trimMat, 0, 1.4, 0);      // a small knot on top
      // a woven label on the cuff
      add(new THREE.PlaneGeometry(0.5, 0.2), trimMat, 0, 0.28, 1.012);
    }

    // centre it
    root.position.set(0, 0, 0);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const middle = box.getCenter(new THREE.Vector3());
    parts.forEach(mesh => mesh.position.sub(middle));
    root.scale.setScalar({ bucket: 0.85, sun: 0.6, beanie: 1.05 }[info.type] || 1);
    return info;
  }

  // paint the crown and the brim
  function paint(colours, personal) {
    const logo = colours[3];
    const name = isPersonal(personal);
    const ctx = crownTex.ctx;
    const W = 2048;
    const H = 1024;
    const base = colours[0];

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);

    if (info.type === 'beanie') {
      for (let x = 0; x < W; x += 16) { ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(x, 0, 6, H); ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(x + 8, 0, 3, H); }
    } else {
      grain(ctx, W, H, 0.05);
    }
    if (info.type === 'cap') {              // panel seams with a double row of stitches
      for (let k = 0; k < 6; k++) {
        const x = ((0.25 + 1 / 12 + k / 6) % 1) * W;
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(x - 3, 0, 6, H);
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(x - 13, 0, 2, H);
        ctx.fillRect(x + 11, 0, 2, H);
      }
    }

    const high = info.type === 'cap' ? info.h * 0.42 : info.type === 'beanie' ? 0.62 : info.type === 'sun' ? 0.4 : 0.5;
    const show = (u, draw) => surf.place(ctx, frontU + u, high, draw);
    if (info.type !== 'beanie') {
      show(0, c => mark(c, 0, 0, info.type === 'sun' ? 30 : 46, logo));
    }
    if (name && personal.places.side !== false) {
      const side = ctx2 => drawPersonal(ctx2, { ...personal, ink: personal.ink }, 0, 0, 62, 15);
      show(0.25, side);
    }
    if (name && personal.places.back !== false) {
      show(0.5, ctx2 => drawPersonal(ctx2, personal, 0, 0, 62, 15));
    }
    crownTex.map.needsUpdate = true;

    // the brim, or the cuff of the beanie
    const b = brimTex.ctx;
    b.clearRect(0, 0, 1024, 256);
    b.fillStyle = colours[1];
    b.fillRect(0, 0, 1024, 256);
    if (info.type === 'beanie') {
      for (let x = 0; x < 1024; x += 8) { b.fillStyle = 'rgba(0,0,0,0.22)'; b.fillRect(x, 0, 3, 256); b.fillStyle = 'rgba(255,255,255,0.07)'; b.fillRect(x + 4, 0, 2, 256); }
    } else {
      grain(b, 1024, 256, 0.05);
      b.setLineDash([14, 9]);
      b.strokeStyle = 'rgba(255,255,255,0.35)';
      b.lineWidth = 3;
      for (const s of info.type === 'cap' ? [0.3, 0.5, 0.7, 0.9] : [0.25, 0.5, 0.75, 0.93]) {
        b.beginPath();
        b.moveTo(0, (1 - s) * 256);
        b.lineTo(1024, (1 - s) * 256);
        b.stroke();
      }
      b.setLineDash([]);
    }
    brimTex.map.needsUpdate = true;
  }

  // the label on the beanie cuff has its own little painting
  const label = paintable(512, 200);
  function paintLabel(colours) {
    const c = label.ctx;
    c.fillStyle = colours[2];
    c.fillRect(0, 0, 512, 200);
    c.strokeStyle = tone(colours[2], -0.35);
    c.lineWidth = 6;
    c.strokeRect(8, 8, 496, 184);
    mark(c, 256, 100, 140, colours[3]);
    label.map.needsUpdate = true;
  }

  const goal = new THREE.Color();
  let built = '';
  let key = '';
  let first = true;
  function update(delta, config) {
    const speed = first ? 1 : 1 - Math.exp(-delta * 6);
    first = false;
    if (built !== config.model) {
      built = config.model;
      key = '';
      build(built);
    }
    const { colours, finishes } = config;
    trimMat.color.lerp(goal.set(colours[2]), speed);
    underMat.color.lerp(goal.set(tone(colours[1], -0.3)), speed);
    applyFinish(crownMat, finishes[0], speed);
    applyFinish(brimMat, finishes[1], speed);
    applyFinish(underMat, finishes[1], speed);
    applyFinish(trimMat, finishes[2], speed);

    const personal = config.personal || NO_PERSONAL;
    const next = [built, colours[0], colours[1], colours[2], colours[3], fontsReady(), personal === NO_PERSONAL ? '' : JSON.stringify(personal)].join('|');
    if (next !== key) {
      key = next;
      paint(colours, personal);
      if (info.type === 'beanie') {
        paintLabel(colours);
        const mesh = parts.find(part => part.geometry.type === 'PlaneGeometry');
        if (mesh) { mesh.material = mesh.material === trimMat ? material({ map: label.map, roughness: 0.7 }) : mesh.material; mesh.material.map = label.map; mesh.material.needsUpdate = true; }
      }
    }
  }

  return { mesh: root, update };
}

// ---------- belts ----------

// width: how wide the strap is, thick: how thick it is, buckle: the kind of buckle
const BELTS = {
  Dress: { width: 0.2, thick: 0.035, buckle: 'frame', size: 0.5 },
  Classic: { width: 0.28, thick: 0.045, buckle: 'frame', size: 0.62 },
  Statement: { width: 0.32, thick: 0.05, buckle: 'plate', size: 0.85 },
  Slim: { width: 0.13, thick: 0.03, buckle: 'ring', size: 0.3 },
  Sport: { width: 0.27, thick: 0.04, buckle: 'slide', size: 0.46, webbing: true },
};
const BELT_RADIUS = 1.12;

function rounded(shape, w, h, r) {
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

export function createBelt() {
  const root = new THREE.Group();
  const ring = new THREE.Group();
  root.add(ring);
  ring.rotation.x = 0.5;                   // lean the belt, so we look into it

  const strapMat = material({ roughness: 0.55 });
  const tailMat = material({ roughness: 0.55, transparent: true, alphaTest: 0.5 });
  const edgeMat = material({ roughness: 0.8 });
  const hardware = material({ roughness: 0.25, metalness: 1 });
  const plateFace = material({ roughness: 0.25, metalness: 1 });
  const strapTex = paintable(2048, 256);
  const tailTex = paintable(1024, 256);
  const plateTex = paintable(512, 256);
  strapMat.map = strapTex.map;
  tailMat.map = tailTex.map;
  plateFace.map = plateTex.map;

  let info = null;
  const parts = [];
  const add = (geometry, mat, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(x, y, z);
    ring.add(mesh);
    parts.push(mesh);
    return mesh;
  };

  function build(name) {
    parts.forEach(mesh => { ring.remove(mesh); mesh.geometry.dispose(); });
    parts.length = 0;
    info = BELTS[name];
    const { width: w, thick: t } = info;
    const R = BELT_RADIUS;

    // the strap: a thin ring with an outer face, an inner lining and two edges
    add(new THREE.CylinderGeometry(R + t, R + t, w, 200, 1, true), strapMat);
    add(new THREE.CylinderGeometry(R, R, w, 200, 1, true), edgeMat);
    for (const y of [-w / 2, w / 2]) add(new THREE.RingGeometry(R, R + t, 200), edgeMat, 0, y, 0).rotation.x = Math.PI / 2;

    // the free end of the belt, lying on the outside with its tip pointing left
    const start = -0.95;
    const length = 0.86;
    add(new THREE.CylinderGeometry(R + t + 0.012, R + t + 0.012, w * 0.98, 120, 1, true, start, length), tailMat);
    // and a keeper that holds the free end
    add(new THREE.CylinderGeometry(R + t * 2 + 0.03, R + t * 2 + 0.03, w * 1.05, 24, 1, true, -0.4, 0.07), edgeMat);
    add(new THREE.CylinderGeometry(R + t + 0.012, R + t + 0.012, w * 1.05, 24, 1, true, -0.4, 0.07), edgeMat);

    // the buckle sits at the front
    const z = R + t + 0.035;
    const bh = w + 0.07;
    if (info.buckle === 'frame' || info.buckle === 'slide') {
      const slide = info.buckle === 'slide';
      const outer = rounded(new THREE.Shape(), info.size, bh, 0.05);
      outer.holes.push(rounded(new THREE.Path(), info.size - (slide ? 0.16 : 0.12), bh - 0.1, 0.03));
      const frame = new THREE.ExtrudeGeometry(outer, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 });
      add(frame, hardware, 0, 0, z - 0.015);
      if (!slide) {
        add(new THREE.BoxGeometry(info.size * 0.6, 0.035, 0.03), hardware, -info.size * 0.08, 0, z + 0.005);      // the prong
        add(new THREE.BoxGeometry(0.05, bh - 0.02, 0.04), hardware, info.size * 0.3, 0, z);                            // the bar it rests on
      } else {
        add(new THREE.BoxGeometry(0.05, bh - 0.02, 0.04), hardware, 0, 0, z);
      }
    }
    if (info.buckle === 'plate') {
      const plate = new RoundedBoxGeometry(info.size, bh + 0.06, 0.06, 5, 0.035);
      add(plate, [hardware, hardware, hardware, hardware, plateFace, hardware], 0, 0, z + 0.005);
    }
    if (info.buckle === 'ring') {
      add(new THREE.TorusGeometry(0.17, 0.024, 16, 48), hardware, 0, 0, z);
      add(new THREE.BoxGeometry(0.3, 0.025, 0.025), hardware, -0.02, 0, z + 0.005);
      add(new THREE.BoxGeometry(0.035, 0.3, 0.03), hardware, 0.17, 0, z);
    }
  }

  // paint the strap, the free end and the plate
  function paint(colours, personal) {
    const stitch = colours[3];
    const base = colours[0];
    const webbing = info.webbing;
    const s = strapTex.ctx;
    s.fillStyle = base;
    s.fillRect(0, 0, 2048, 256);
    if (webbing) {
      for (let x = 0; x < 2048; x += 14) { s.fillStyle = 'rgba(0,0,0,0.2)'; s.fillRect(x, 0, 5, 256); s.fillStyle = 'rgba(255,255,255,0.08)'; s.fillRect(x + 7, 0, 3, 256); }
      s.fillStyle = colours[3];
      s.fillRect(0, 100, 2048, 14);
      s.fillRect(0, 142, 2048, 14);
    } else {
      grain(s, 2048, 256, 0.07);
      s.setLineDash([22, 14]);
      s.strokeStyle = stitch;
      s.lineWidth = 4;
      for (const y of [26, 230]) { s.beginPath(); s.moveTo(0, y); s.lineTo(2048, y); s.stroke(); }
      s.setLineDash([]);
    }
    strapTex.map.needsUpdate = true;

    // the free end: pointed tip, holes, stitching and the name
    const c = tailTex.ctx;
    c.clearRect(0, 0, 1024, 256);
    c.fillStyle = base;
    c.beginPath();
    c.moveTo(0, 128);
    c.quadraticCurveTo(40, 20, 170, 0);
    c.lineTo(1024, 0);
    c.lineTo(1024, 256);
    c.lineTo(170, 256);
    c.quadraticCurveTo(40, 236, 0, 128);
    c.fill();
    if (webbing) {
      c.save();
      c.clip();
      for (let x = 0; x < 1024; x += 14) { c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(x, 0, 5, 256); }
      c.fillStyle = colours[3];
      c.fillRect(0, 100, 1024, 14);
      c.fillRect(0, 142, 1024, 14);
      c.restore();
    } else {
      grain(c, 1024, 256, 0.07);
      c.setLineDash([22, 14]);
      c.strokeStyle = stitch;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(60, 128);
      c.quadraticCurveTo(80, 38, 190, 26);
      c.lineTo(1024, 26);
      c.moveTo(60, 128);
      c.quadraticCurveTo(80, 218, 190, 230);
      c.lineTo(1024, 230);
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = tone(base, -0.7);
      for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(240 + i * 70, 128, 14, 0, TAU); c.fill(); }
    }
    if (isPersonal(personal) && personal.places.tail !== false) drawPersonal(c, personal, 720, 128, 400, 100);
    else if (!webbing) { c.fillStyle = tone(base, 0.22); c.font = 'italic 500 48px "Bodoni Moda", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Dollar $ign', 720, 132, 400); }
    tailTex.map.needsUpdate = true;

    // the face of the big plate buckle
    const p = plateTex.ctx;
    p.fillStyle = colours[2];
    p.fillRect(0, 0, 512, 256);
    p.strokeStyle = tone(colours[2], -0.4);
    p.lineWidth = 6;
    p.strokeRect(14, 14, 484, 228);
    mark(p, 256, 128, 170, tone(colours[2], -0.6));
    plateTex.map.needsUpdate = true;
  }

  const goal = new THREE.Color();
  let built = '';
  let key = '';
  let first = true;
  function update(delta, config) {
    const speed = first ? 1 : 1 - Math.exp(-delta * 6);
    first = false;
    if (built !== config.model) { built = config.model; key = ''; build(built); }
    const { colours, finishes } = config;
    edgeMat.color.lerp(goal.set(colours[1]), speed);
    hardware.color.lerp(goal.set(colours[2]), speed);
    plateFace.color.set('#ffffff');
    applyFinish(strapMat, finishes[0], speed);
    applyFinish(tailMat, finishes[0], speed);
    applyFinish(edgeMat, finishes[1], speed);
    applyFinish(hardware, finishes[2], speed);
    root.scale.setScalar(0.92 + ((config.size || 34) - 28) * 0.011);

    const personal = config.personal || NO_PERSONAL;
    const next = [built, colours[0], colours[2], colours[3], fontsReady(), personal === NO_PERSONAL ? '' : JSON.stringify(personal)].join('|');
    if (next !== key) { key = next; paint(colours, personal); }
  }
  return { mesh: root, update };
}

// ---------- wallets ----------

const WALLETS = {
  Bifold: { w: 1.9, h: 1.3, d: 0.26, r: 0.07, cards: 2 },
  Cardholder: { w: 1.4, h: 0.92, d: 0.16, r: 0.06, cards: 3 },
  Long: { w: 2.7, h: 1.3, d: 0.28, r: 0.08, zip: true },
  Clutch: { w: 2.6, h: 1.45, d: 0.34, r: 0.1, flap: true },
  Mini: { w: 1.35, h: 1.0, d: 0.42, r: 0.18, zip: true, key: true },
};

export function createWallet() {
  const root = new THREE.Group();
  const holder = new THREE.Group();
  root.add(holder);
  holder.rotation.set(-0.12, -0.5, 0);

  const bodyMat = material({ roughness: 0.55 });
  const sideMat = material({ roughness: 0.8 });
  const flapMat = material({ roughness: 0.55 });
  const hardware = material({ roughness: 0.25, metalness: 1 });
  const cardMats = ['#f1ead9', '#d4af6a', '#1a1a1a'].map(colour => material({ color: colour, roughness: 0.4 }));
  const bodyTex = paintable(1024, 1024);
  const flapTex = paintable(1024, 512);
  bodyMat.map = bodyTex.map;
  flapMat.map = flapTex.map;

  let info = null;
  const parts = [];
  const add = (geometry, mat, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(x, y, z);
    holder.add(mesh);
    parts.push(mesh);
    return mesh;
  };

  function build(name) {
    parts.forEach(mesh => { holder.remove(mesh); mesh.geometry.dispose(); });
    parts.length = 0;
    info = WALLETS[name];
    const { w, h, d, r } = info;

    // cards peeking out of the top
    for (let i = 0; i < (info.cards || 0); i++) {
      add(new RoundedBoxGeometry(w * 0.78, h * 0.5, 0.02, 3, 0.01), cardMats[i], (i - 1) * 0.07, h * 0.5 * 0.5 + h * 0.1 - i * 0.05, -d * 0.18 + i * 0.012);
    }
    // the body: the front and back are painted, the edges are plain
    add(new RoundedBoxGeometry(w, h, d, 6, r), [sideMat, sideMat, sideMat, sideMat, bodyMat, bodyMat]);

    if (info.flap) {                      // the flap of the clutch, with a clasp
      add(new RoundedBoxGeometry(w * 1.005, h * 0.62, 0.05, 5, 0.03), [sideMat, sideMat, sideMat, sideMat, flapMat, sideMat], 0, h * 0.2, d / 2 + 0.01);
      add(new RoundedBoxGeometry(0.34, 0.2, 0.05, 4, 0.03), hardware, 0, h * 0.2 - h * 0.31 + 0.02, d / 2 + 0.06);
    }
    if (info.zip) {                       // a zip along the top, with a pull
      add(new THREE.BoxGeometry(w * 0.96, 0.05, d * 1.03), hardware, 0, h / 2 - 0.02, 0);
      add(new RoundedBoxGeometry(0.16, 0.26, 0.045, 3, 0.02), hardware, w * 0.34, h / 2 - 0.14, d / 2 + 0.01);
    }
    if (info.key) {
      add(new THREE.TorusGeometry(0.13, 0.02, 12, 32), hardware, -w / 2 - 0.03, h / 2 - 0.15, 0).rotation.y = Math.PI / 2;
    }
    root.scale.setScalar(2.6 / Math.max(w, 1.9 + 0.3));
  }

  function paint(colours, personal) {
    const { w, h } = info;
    const body = colours[0];
    const stitch = colours[3];
    const H = Math.round(1024 * h / w * (w > 2 ? 1 : 1));
    // the front is painted on a square canvas stretched over the front, so draw in its own proportions
    const ctx = bodyTex.ctx;
    const W = 1024;
    const HH = 1024;
    const sx = W / w;
    const sy = HH / h;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = body;
    ctx.fillRect(0, 0, W, HH);
    grain(ctx, W, HH, 0.07);
    // dashed stitching near the edge
    ctx.setLineDash([22, 14]);
    ctx.strokeStyle = stitch;
    ctx.lineWidth = 4;
    const m = 0.1;
    ctx.beginPath();
    ctx.roundRect(m * sx, m * sy, W - 2 * m * sx, HH - 2 * m * sy, 0.06 * sx);
    ctx.stroke();
    ctx.setLineDash([]);

    // the mark, and the brand or the owner's name. drawn in centimetres so they keep their shape.
    const named = isPersonal(personal) && personal.places.front !== false;
    const emboss = (x, y, draw) => {
      for (const [dx, dy, colour] of [[2, 2, 'rgba(255,255,255,0.22)'], [-1.5, -1.5, 'rgba(0,0,0,0.5)'], [0, 0, tone(body, -0.03)]]) {
        ctx.save();
        ctx.translate(x * sx + dx, y * sy + dy);
        ctx.scale(sx / 100, sy / 100);
        draw(colour);
        ctx.restore();
      }
    };
    const size = Math.min(w, h) * 0.3 * 100;
    const top = info.flap ? 0.2 : 0.38;
    if (!info.flap) emboss(w / 2, h * top, colour => mark(ctx, 0, 0, size, colour));
    if (named) {
      ctx.save();
      ctx.translate(w / 2 * sx, h * (info.flap ? 0.82 : 0.76) * sy);
      ctx.scale(sx / 100, sy / 100);
      drawPersonal(ctx, personal, 0, 0, Math.min(w * 0.62, 1.4) * 100, Math.min(h * 0.16, 0.3) * 100);
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(w / 2 * sx, h * (info.flap ? 0.82 : 0.76) * sy);
      ctx.scale(sx / 100, sy / 100);
      ctx.fillStyle = tone(body, 0.28);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'italic 500 14px "Bodoni Moda", serif';
      ctx.fillText('Dollar $ign', 0, 0, 90);
      ctx.restore();
    }
    ctx.restore();
    bodyTex.map.needsUpdate = true;

    // the flap of the clutch
    const f = flapTex.ctx;
    f.fillStyle = body;
    f.fillRect(0, 0, 1024, 512);
    grain(f, 1024, 512, 0.07);
    f.setLineDash([22, 14]);
    f.strokeStyle = stitch;
    f.lineWidth = 4;
    f.beginPath();
    f.roundRect(30, 30, 964, 452, 40);
    f.stroke();
    f.setLineDash([]);
    mark(f, 512, 200, 200, tone(body, -0.1));
    flapTex.map.needsUpdate = true;
    void H;
  }

  const goal = new THREE.Color();
  let built = '';
  let key = '';
  let first = true;
  function update(delta, config) {
    const speed = first ? 1 : 1 - Math.exp(-delta * 6);
    first = false;
    if (built !== config.model) { built = config.model; key = ''; build(built); }
    const { colours, finishes } = config;
    sideMat.color.lerp(goal.set(colours[1]), speed);
    hardware.color.lerp(goal.set(colours[2]), speed);
    applyFinish(bodyMat, finishes[0], speed);
    applyFinish(flapMat, finishes[0], speed);
    applyFinish(sideMat, finishes[1], speed);
    applyFinish(hardware, finishes[2], speed);

    const personal = config.personal || NO_PERSONAL;
    const next = [built, colours[0], colours[3], fontsReady(), personal === NO_PERSONAL ? '' : JSON.stringify(personal)].join('|');
    if (next !== key) { key = next; paint(colours, personal); }
  }
  return { mesh: root, update };
}