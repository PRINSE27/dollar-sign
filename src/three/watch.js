import * as THREE from 'three';
import { mark } from './logo.js';
import { CASES, STRAPS } from '../data/watches.js';
import { NO_PERSONAL, isPersonal } from '../data/personal.js';
import { drawPersonal, fontsReady } from './personal.js';
import { paintLCD, paintSmart } from './screens.js';

// the models that use the square case, and the two with a screen
const SQUARE = ['Carré', 'Digital', 'Smart', 'Luna'];
// the ladies' watches are smaller, and share the dial of a bigger model
const SMALL = ['Petite', 'Luna'];
const LOOK = { Petite: 'Minimal', Luna: 'Carré' };
const SCREENS = ['Digital', 'Smart'];

// The whole watch is built from simple shapes, so every piece can change
export function createWatch() {
  const watch = new THREE.Group();

  const metal = (colour, roughness = 0.22) =>
    new THREE.MeshStandardMaterial({ color: colour, metalness: 1, roughness });
  const add = (parent, geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };

  const caseMetal = metal('#e2bd6f');
  const handMetal = metal('#f0d592', 0.15);
  const dialMaterial = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.3 });
  const strapMaterial = new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide });

  // case and glass ring
  const outline = [[0, -0.14], [0.66, -0.14], [0.74, -0.1], [0.77, 0], [0.76, 0.08], [0.71, 0.13], [0.66, 0.14], [0.64, 0.09], [0, 0.09]]
    .map(point => new THREE.Vector2(...point));
  const round = new THREE.Group();
  const square = new THREE.Group();
  watch.add(round, square);

  add(round, new THREE.LatheGeometry(outline, 96), caseMetal).rotation.x = Math.PI / 2;
  add(round, new THREE.TorusGeometry(0.69, 0.04, 24, 96), caseMetal, 0, 0, 0.14);
  const diverRing = add(round, new THREE.RingGeometry(0.645, 0.75, 96),
    new THREE.MeshStandardMaterial({ color: '#0c0c0c', roughness: 0.15, metalness: 0.4 }), 0, 0, 0.175);
  add(round, new THREE.CircleGeometry(0.645, 96), dialMaterial, 0, 0, 0.096);

  // the square case of the Carré
  const roundedBox = (path, w, h, r) => {
    const x = -w / 2;
    const y = -h / 2;
    path.moveTo(x + r, y);
    path.lineTo(x + w - r, y);
    path.quadraticCurveTo(x + w, y, x + w, y + r);
    path.lineTo(x + w, y + h - r);
    path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    path.lineTo(x + r, y + h);
    path.quadraticCurveTo(x, y + h, x, y + h - r);
    path.lineTo(x, y + r);
    path.quadraticCurveTo(x, y, x + r, y);
    return path;
  };
  const body = new THREE.ExtrudeGeometry(roundedBox(new THREE.Shape(), 1.44, 1.44, 0.26),
    { depth: 0.2, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4 });
  add(square, body, caseMetal, 0, 0, -0.14);
  const bezel = roundedBox(new THREE.Shape(), 1.44, 1.44, 0.26);
  bezel.holes.push(roundedBox(new THREE.Path(), 1.2, 1.2, 0.16));
  add(square, new THREE.ExtrudeGeometry(bezel,
    { depth: 0.04, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.02, bevelSegments: 3 }), caseMetal, 0, 0, 0.09);
  const squareDial = new THREE.ShapeGeometry(roundedBox(new THREE.Shape(), 1.2, 1.2, 0.16), 12);
  const squareUv = squareDial.attributes.uv;
  for (let i = 0; i < squareUv.count; i++) {
    squareUv.setXY(i, squareDial.attributes.position.getX(i) / 1.2 + 0.5, squareDial.attributes.position.getY(i) / 1.2 + 0.5);
  }
  add(square, squareDial, dialMaterial, 0, 0, 0.096);

  // hands
  const hand = (length, width, z, material) => {
    const shape = new THREE.Shape();
    shape.moveTo(-width, -0.09);
    shape.lineTo(width, -0.09);
    shape.lineTo(width * 0.45, length);
    shape.lineTo(-width * 0.45, length);
    const group = new THREE.Group();
    add(group, new THREE.ExtrudeGeometry(shape, { depth: 0.008, bevelEnabled: false }), material, 0, 0, z);
    watch.add(group);
    return group;
  };
  const hourHand = hand(0.33, 0.028, 0.108, handMetal);
  const minuteHand = hand(0.52, 0.022, 0.122, handMetal);
  const secondHand = hand(0.57, 0.008, 0.136, metal('#b3202c', 0.3));
  const cap = add(watch, new THREE.CylinderGeometry(0.035, 0.035, 0.04, 32), handMetal, 0, 0, 0.14);
  cap.rotation.x = Math.PI / 2;

  // crown, buttons and lugs
  const crown = add(watch, new THREE.CylinderGeometry(0.09, 0.09, 0.13, 24), caseMetal, 0.82, 0, 0);
  crown.rotation.z = Math.PI / 2;
  const pushers = [0.3, -0.3].map(y => {
    const button = add(watch, new THREE.CylinderGeometry(0.055, 0.055, 0.14, 20), caseMetal, 0.75, y, 0);
    button.rotation.z = Math.PI / 2 - y;
    return button;
  });
  for (const x of [-0.42, 0.42]) {
    for (const y of [-0.73, 0.73]) {
      add(watch, new THREE.BoxGeometry(0.15, 0.34, 0.14), caseMetal, x, y, -0.03).rotation.x = y > 0 ? -0.25 : 0.25;
    }
  }

  // engraved case back
  const texture = (size, draw) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    draw(canvas.getContext('2d'));
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return map;
  };
  const backMaterial = metal('#e2bd6f', 0.3);
  // the engraving on the case back, with the owner's name or signature when asked
  function paintBack(personal) {
    const engrave = isPersonal(personal) && personal.places.back !== false;
    backMaterial.map?.dispose();
    backMaterial.map = texture(512, ctx => {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, 512, 512);
      mark(ctx, 256, engrave ? 185 : 225, engrave ? 190 : 230, '#4a3a18');
      ctx.fillStyle = '#4a3a18';
      ctx.textAlign = 'center';
      ctx.font = `italic 500 ${engrave ? 40 : 46}px "Bodoni Moda", serif`;
      ctx.fillText('Dollar $ign', 256, engrave ? 320 : 410);
      if (engrave) drawPersonal(ctx, { ...personal, ink: '#4a3a18' }, 256, 420, 380, 90);
    });
    backMaterial.needsUpdate = true;
  }
  paintBack(NO_PERSONAL);
  const backPlate = add(watch, new THREE.CircleGeometry(0.62, 96), backMaterial, 0, 0, -0.145);
  backPlate.rotation.y = Math.PI;

  // strap: leather band or metal links, following the shape of a wrist
  const links = new THREE.Group();
  const leather = new THREE.Group();
  watch.add(links, leather);
  for (const side of [1, -1]) {
    const curve = new THREE.CatmullRomCurve3(
      [[0, 0.72, -0.04], [0, 1.15, -0.2], [0, 1.42, -0.6], [0, 1.3, -1.1], [0, 0.75, -1.38]]
        .map(([x, y, z]) => new THREE.Vector3(x, y * side, z)));

    const vertices = [];
    const index = [];
    curve.getSpacedPoints(60).forEach((p, i) => {
      const t = curve.getTangentAt(i / 60);
      const normal = new THREE.Vector3(0, -t.z, t.y).normalize();
      const w = 0.34 - 0.06 * i / 60;
      for (const [a, b] of [[-w, 0.04], [-w * 0.86, 0.065], [w * 0.86, 0.065], [w, 0.04], [w, -0.03], [-w, -0.03]]) {
        vertices.push(p.x + a, p.y + normal.y * b * side, p.z + normal.z * b * side);
      }
      if (i < 60) {
        for (let j = 0; j < 6; j++) {
          const a = i * 6 + j;
          const b = i * 6 + ((j + 1) % 6);
          index.push(a, b, a + 6, b, b + 6, a + 6);
        }
      }
    });
    const band = new THREE.BufferGeometry();
    band.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    band.setIndex(index);
    const flat = band.toNonIndexed();
    flat.computeVertexNormals();
    add(leather, flat, strapMaterial);

    for (let i = 1; i < 22; i++) {
      const point = curve.getPointAt(i / 22);
      const tangent = curve.getTangentAt(i / 22);
      for (const [x, width, depth] of [[0, 0.2, 0.095], [-0.235, 0.17, 0.075], [0.235, 0.17, 0.075]]) {
        const link = add(links, new THREE.BoxGeometry(width, 0.1, depth), caseMetal, x, point.y, point.z);
        link.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
      }
    }
  }

  // close the back of the strap with a clasp
  add(leather, new THREE.BoxGeometry(0.56, 1.52, 0.07), strapMaterial, 0, 0, -1.39);
  add(links, new THREE.BoxGeometry(0.56, 1.52, 0.07), caseMetal, 0, 0, -1.39);
  add(watch, new THREE.BoxGeometry(0.62, 0.36, 0.11), caseMetal, 0, 0, -1.4);

  // the open movement of the Skeleton: gears and bridges seen through the dial
  function movement(ctx, colour, ink) {
    const plate = ctx.createRadialGradient(0, 0, 0, 0, 0, 470);
    plate.addColorStop(0, '#2b2620');
    plate.addColorStop(1, '#0f0d0a');
    ctx.fillStyle = plate;
    ctx.beginPath();
    ctx.arc(0, 0, 450, 0, Math.PI * 2);
    ctx.fill();

    const gear = (x, y, radius, teeth) => {
      const metal = ctx.createLinearGradient(x - radius, y - radius, x + radius, y + radius);
      metal.addColorStop(0, '#f0d592');
      metal.addColorStop(1, '#9a7a35');
      ctx.fillStyle = metal;
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const angle = i * Math.PI / teeth;
        const r = i % 2 ? radius * 0.9 : radius;
        ctx.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
      }
      ctx.closePath();
      ctx.fill();
      // open the gear up, leaving spokes
      ctx.fillStyle = '#17140f';
      ctx.beginPath();
      ctx.arc(x, y, radius * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c9a55c';
      ctx.lineWidth = Math.max(6, radius * 0.07);
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(i * 1.2566) * radius * 0.72, y + Math.sin(i * 1.2566) * radius * 0.72);
        ctx.stroke();
      }
      ctx.fillStyle = '#e2bd6f';
      ctx.beginPath();
      ctx.arc(x, y, radius * 0.16, 0, Math.PI * 2);
      ctx.fill();
    };
    gear(-130, 120, 250, 34);
    gear(215, -70, 150, 24);
    gear(170, 250, 105, 18);
    gear(-260, -210, 115, 20);

    // curved bridge across the movement
    ctx.strokeStyle = '#b8964a';
    ctx.lineWidth = 34;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-40, -20, 330, -0.9, 0.5);
    ctx.stroke();
    ctx.strokeStyle = colour;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(-40, -20, 330, -0.9, 0.5);
    ctx.stroke();
  }

  // where the name goes on each dial: [x, y, width, height]
  const NAME_SPOT = {
    Chronograph: [0, 375, 300, 58],
    Skeleton: [0, 330, 420, 80],
    Minimal: [0, 250, 480, 80],
    other: [0, 305, 520, 90],
  };

  // the dial is painted on a canvas, and repainted when the model or colour changes
  function paintDial(name, colour, personal, now) {
    const model = LOOK[name] || name;
    const value = parseInt(colour.slice(1), 16);
    const bright = 0.299 * (value >> 16) + 0.587 * ((value >> 8) & 255) + 0.114 * (value & 255);
    const ink = bright > 150 ? '#1b1710' : '#e9cf8f';
    dialMaterial.map?.dispose();
    dialMaterial.map = texture(1024, ctx => {
      if (model === 'Digital') return paintLCD(ctx, colour, personal, now);
      if (model === 'Smart') return paintSmart(ctx, colour, personal, now);
      ctx.fillStyle = colour;
      ctx.fillRect(0, 0, 1024, 1024);
      ctx.translate(512, 512);
      ctx.fillStyle = ink;
      const edge = model === 'Carré' ? 430 : 490;      // the square dial is smaller
      for (let i = 0; i < 60; i++) {          // minute and hour marks
        if (model === 'Carré' && i % 5) continue;
        if (model === 'Minimal' && i % 15) continue;
        ctx.save();
        ctx.rotate(i * Math.PI / 30);
        if (model === 'Minimal') ctx.fillRect(-4, -edge, 8, 70);
        else if (i % 5) ctx.fillRect(-2, -edge, 4, 20);
        else ctx.fillRect(-9, -edge - 2, 18, i % 15 ? 62 : 80);
        ctx.restore();
      }
      if (model === 'Skeleton') {
        movement(ctx, colour, ink);
        ctx.fillStyle = ink;
      }
      const big = model === 'Skeleton' ? 0.55 : model === 'Minimal' ? 0.8 : 1;
      mark(ctx, 0, model === 'Skeleton' ? -380 : model === 'Minimal' ? -240 : -275, 210 * big, ink);
      ctx.textAlign = 'center';
      ctx.font = `italic 500 ${model === 'Skeleton' ? 52 : 82}px "Bodoni Moda", serif`;
      ctx.fillText('Dollar $ign', 0, model === 'Skeleton' ? -300 : model === 'Minimal' ? -60 : -95);
      ctx.font = '30px Jost, sans-serif';
      const named = isPersonal(personal) && personal.places.dial !== false;
      // the crowded Chronograph dial swaps its model label for the owner's name
      if (!(named && model === 'Chronograph') && model !== 'Minimal') {
        ctx.fillText(name.toUpperCase(), 0, model === 'Chronograph' ? 355 : model === 'Skeleton' ? 400 : 190);
      }
      // the owner's name or signature printed on the dial
      if (named) {
        const [x, y, w, h] = NAME_SPOT[model] || NAME_SPOT.other;
        if (model === 'Skeleton') {
          ctx.fillStyle = 'rgba(10, 8, 6, 0.75)';
          ctx.fillRect(x - w / 2 - 14, y - h / 2 - 8, w + 28, h + 16);
        }
        drawPersonal(ctx, personal, x, y, w, h);
      }
      if (model === 'Chronograph') {
        for (const [x, y] of [[-215, 40], [215, 40], [0, 215]]) {
          ctx.strokeStyle = ink;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(x, y, 100, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillRect(x - 3, y - 78, 6, 92);
        }
      }
    });
    dialMaterial.needsUpdate = true;
  }

  const goal = new THREE.Color();
  let dialKey = '';
  let first = true;
  let seenPersonal = null;
  let stamp = 0;       // counts how many times the personalisation changed
  let seenFonts = false;

  function update(delta, config) {
    const speed = first ? 1 : 1 - Math.exp(-delta * 6);
    first = false;

    const caseColour = CASES[config.caseName];
    for (const material of [caseMetal, backMaterial]) material.color.lerp(goal.set(caseColour), speed);
    handMetal.color.lerp(goal.set(config.caseName === 'Black onyx' ? '#e2bd6f' : caseColour), speed);
    if (STRAPS[config.strap]) strapMaterial.color.lerp(goal.set(STRAPS[config.strap]), speed);

    links.visible = config.strap === 'Metal links';
    leather.visible = !links.visible;
    diverRing.visible = config.model === 'Marine';
    watch.scale.setScalar(SMALL.includes(config.model) ? 0.62 : 0.8);
    const squareModel = SQUARE.includes(config.model);
    const screen = SCREENS.includes(config.model);
    for (const part of [hourHand, minuteHand, secondHand, cap]) part.visible = !screen;
    round.visible = !squareModel;
    square.visible = squareModel;
    crown.position.x = squareModel ? 0.78 : 0.82;
    backPlate.position.z = squareModel ? -0.176 : -0.145;   // the square case is a little thicker
    pushers.forEach(button => { button.visible = config.model === 'Chronograph' || config.model === 'Digital'; });

    const personal = config.personal || NO_PERSONAL;
    if (personal !== seenPersonal || fontsReady() !== seenFonts) {
      seenPersonal = personal;
      seenFonts = fontsReady();
      stamp += 1;
      paintBack(personal);
    }

    // the screens show the real time, so they are painted again every second (the smart watch every minute)
    const clock = new Date();
    const tick = config.model === 'Digital' ? clock.getSeconds() + 60 * clock.getMinutes() : config.model === 'Smart' ? clock.getMinutes() : '';
    const key = config.model + config.dial + stamp + tick;
    if (dialKey !== key) {
      dialKey = key;
      paintDial(config.model, config.dial, personal, clock);
    }

    // show the real time
    const now = new Date();
    const seconds = now.getSeconds() + now.getMilliseconds() / 1000;
    const minutes = now.getMinutes() + seconds / 60;
    secondHand.rotation.z = -seconds * Math.PI / 30;
    minuteHand.rotation.z = -minutes * Math.PI / 30;
    hourHand.rotation.z = -((now.getHours() % 12) + minutes / 60) * Math.PI / 6;
  }

  watch.scale.setScalar(0.8);
  return { mesh: watch, update };
}