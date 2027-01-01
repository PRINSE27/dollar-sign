import * as THREE from 'three';
import { mark } from './logo.js';
import { FINISHES } from '../data/footwear.js';
import { NO_PERSONAL, isPersonal } from '../data/personal.js';
import { drawPersonal, fontsReady } from './personal.js';

// The outline of a right foot seen from above: x runs from heel (-1) to toe (+1), z across the foot.
// The outer side of the foot (little toe) is +z.
const FOOT = [[-1.0, 0.0], [-0.92, 0.2], [-0.72, 0.29], [-0.4, 0.3], [-0.1, 0.3], [0.2, 0.37], [0.5, 0.4], [0.78, 0.36],
  [0.96, 0.2], [1.0, -0.05], [0.95, -0.28], [0.78, -0.4], [0.5, -0.42], [0.2, -0.38], [-0.1, -0.3], [-0.4, -0.3], [-0.72, -0.29], [-0.92, -0.2]];

// Each model: how thick the sole is, and its straps.
// A strap over the foot: x (where), width, height (how high it arches), tilt (how much it leans back at the outer edge), pad (thickness)
const MODELS = {
  Slide: {
    sole: 0.2, bevel: 0.04, badge: 0.2,
    over: [{ x: 0.42, width: 0.5, height: 0.36, tilt: 0.04, pad: 0.15 }],
  },
  Floater: {
    sole: 0.22, bevel: 0.04, badge: 0.16, buckle: true,
    over: [{ x: 0.5, width: 0.3, height: 0.3, tilt: 0.1, pad: 0.07 }, { x: 0.0, width: 0.3, height: 0.37, tilt: 0.1, pad: 0.07 }],
    heel: { x: -0.86, width: 0.28, rise: 0.22, pad: 0.07, reach: -0.3 },
  },
  Sandal: {
    sole: 0.1, bevel: 0.025, buckle: true,
    over: [{ x: 0.52, width: 0.13, height: 0.22, tilt: 0.06, pad: 0.04 }, { x: 0.28, width: 0.13, height: 0.27, tilt: 0.06, pad: 0.04 }],
    heel: { x: -0.84, width: 0.16, rise: 0.3, pad: 0.04, reach: -0.15 },
  },
    Mule: {
    sole: 0.12, bevel: 0.03, badge: 0.14,
    over: [{ x: 0.4, width: 0.55, height: 0.3, tilt: 0.04, pad: 0.06 }],
  },
  Strappy: {
    sole: 0.1, bevel: 0.025, buckle: true,
    over: [{ x: 0.6, width: 0.1, height: 0.2, tilt: 0.05, pad: 0.035 }, { x: 0.4, width: 0.1, height: 0.25, tilt: 0.05, pad: 0.035 }, { x: 0.2, width: 0.1, height: 0.28, tilt: 0.05, pad: 0.035 }],
    heel: { x: -0.84, width: 0.13, rise: 0.32, pad: 0.035, reach: -0.15 },
  },
  Clog: {
    sole: 0.24, bevel: 0.045, dome: true, badge: 0.18,
    over: [],
    heel: { x: -0.86, width: 0.3, rise: 0.24, pad: 0.08, reach: -0.38 },
  },
};

// pushes an outline outwards (or inwards when "distance" is negative)
function offset(points, distance) {
  let area = 0;
  points.forEach((p, i) => { const q = points[(i + 1) % points.length]; area += p[0] * q[1] - q[0] * p[1]; });
  const turn = area > 0 ? 1 : -1;
  return points.map((p, i) => {
    const a = points[(i + points.length - 1) % points.length];
    const b = points[(i + 1) % points.length];
    const tangent = new THREE.Vector2(b[0] - a[0], b[1] - a[1]).normalize();
    return [p[0] + tangent.y * turn * distance, p[1] - tangent.x * turn * distance];
  });
}

// a smooth closed outline, ready to extrude. side flips the foot for the left shoe.
function flatShape(points, side) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, z * side, 0)), true);
  const line = curve.getPoints(120);
  line.pop();
  return line.map(p => [p.x, p.y]);
}

// a slab shaped like the foot, lying flat with its bottom at "bottom"
function slab(points, side, bottom, thickness, bevel) {
  const shape = new THREE.Shape(flatShape(points, side).map(([x, z]) => new THREE.Vector2(x, -z)));
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 1,
  });
  geometry.rotateX(-Math.PI / 2);          // extrude upwards, and the shape's y becomes -z
  geometry.translate(0, bottom + bevel, 0);
  return geometry;
}

// a flat strap that follows a path. "across" is the direction of its width.
function ribbon(path, width, thick, across) {
  const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p)));
  const steps = 80;
  const profile = [[-1, 0.5], [-0.86, 1], [0.86, 1], [1, 0.5], [1, -0.5], [-1, -0.5]];
  const vertices = [];
  const index = [];
  for (let i = 0; i <= steps; i++) {
    const p = curve.getPointAt(i / steps);
    const tangent = curve.getTangentAt(i / steps);
    const up = new THREE.Vector3().crossVectors(across, tangent).normalize();
    for (const [a, b] of profile) {
      vertices.push(
        p.x + across.x * a * width / 2 + up.x * b * thick / 2,
        p.y + across.y * a * width / 2 + up.y * b * thick / 2,
        p.z + across.z * a * width / 2 + up.z * b * thick / 2,
      );
    }
    if (i < steps) {
      for (let j = 0; j < 6; j++) {
        const a = i * 6 + j;
        const b = i * 6 + ((j + 1) % 6);
        index.push(a, b, a + 6, b, b + 6, a + 6);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function texture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return { map, canvas };
}

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);

export function createFootwear() {
  const root = new THREE.Group();
  const pair = new THREE.Group();
  root.add(pair);

  const material = () => new THREE.MeshPhysicalMaterial({ color: '#141414', roughness: 0.6, metalness: 0, side: THREE.DoubleSide });
  const materials = [material(), material(), material(), material()];   // sole, footbed, straps, hardware
  const [soleMaterial, footbedMaterial, strapMaterial, hardwareMaterial] = materials;
  soleMaterial.side = footbedMaterial.side = THREE.FrontSide;
  const holeMaterial = new THREE.MeshStandardMaterial({ color: '#070707', roughness: 0.9 });

  // the print on the footbed: the $ mark, and the brand or the owner's name
  const print = texture(1024, 512, () => {});
  const printMaterial = new THREE.MeshBasicMaterial({ map: print.map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const badge = texture(256, 256, ctx => {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(128, 128, 126, 0, Math.PI * 2);
    ctx.fill();
    mark(ctx, 128, 128, 200, '#14110b');
  });
  const badgeMaterial = new THREE.MeshStandardMaterial({ map: badge.map, transparent: true, alphaTest: 0.05, metalness: 0.9, roughness: 0.3, color: '#d4af6a' });

  // the branding under the sole: the $ mark and the brand name, the same as on the sneakers
  const underside = texture(1024, 256, () => {});
  const undersideMaterial = new THREE.MeshBasicMaterial({ map: underside.map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  function paintUnderside(ink) {
    const ctx = underside.canvas.getContext('2d');
    ctx.clearRect(0, 0, 1024, 256);
    mark(ctx, 150, 128, 230, ink);
    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'italic 500 104px "Bodoni Moda", serif';
    ctx.fillText('Dollar $ign', 290, 132, 710);
    underside.map.needsUpdate = true;
  }

  function paintPrint(hardware, personal) {
    paintUnderside(hardware);
    const ctx = print.canvas.getContext('2d');
    ctx.clearRect(0, 0, 1024, 512);
    const named = isPersonal(personal) && personal.places.footbed !== false;
    mark(ctx, 512, 120, 170, hardware);
    if (named) {
      drawPersonal(ctx, personal, 512, 340, 920, 220);
    } else {
      ctx.fillStyle = hardware;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'italic 500 110px "Bodoni Moda", serif';
      ctx.fillText('Dollar $ign', 512, 345);
    }
    print.map.needsUpdate = true;
  }

  const meshes = [];
  const add = (parent, geometry, mat, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  };

  // one shoe. side is 1 for the right foot and -1 for the left.
  function buildShoe(info, side) {
    const shoe = new THREE.Group();
    const footbedThick = 0.07;
    const top = info.sole + footbedThick;       // the surface the foot rests on

    add(shoe, slab(offset(FOOT, 0.045), side, 0, info.sole, info.bevel), soleMaterial);
    add(shoe, slab(offset(FOOT, -0.03), side, info.sole - 0.01, footbedThick + 0.01, 0.018), footbedMaterial);

    // the branding on the bottom of the sole
    const bottom = add(shoe, new THREE.PlaneGeometry(1.3, 0.325), undersideMaterial, 0.05, -0.004, 0);
    bottom.rotation.x = Math.PI / 2;

    // the print lies on the footbed under the heel
    const decal = add(shoe, new THREE.PlaneGeometry(0.92, 0.46), printMaterial, -0.5, top + 0.004, 0);
    decal.rotation.x = -Math.PI / 2;

    // straps that go over the foot, from the outer edge to the inner edge
    for (const strap of info.over) {
      const edge = x => {          // how far the foot reaches at this x, a little inside the edge
        const reach = x > 0.8 ? 0.3 : 0.34;
        return reach;
      };
      const path = [];
      for (let i = 0; i <= 10; i++) {
        const u = i / 10;
        const z = (1 - 2 * u) * edge(strap.x);     // from +z (outer) to -z (inner)
        const lift = Math.sin(Math.PI * u) ** 0.55;
        path.push([strap.x - strap.tilt * (1 - 2 * u), top - 0.02 + strap.height * lift, z * side]);
      }
      if (side < 0) path.reverse();    // every strap runs from +z to -z, so it bulges upwards
      add(shoe, ribbon(path, strap.width, strap.pad, X), strapMaterial);

      // the little rivets where the strap meets the sole
      for (const end of [path[0], path.at(-1)]) {
        add(shoe, new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16), hardwareMaterial, end[0], top + 0.03, end[2] * 1.02).rotation.z = Math.PI / 2;
      }
    }

    // the $ badge on top of the first strap
    if (info.badge && info.over.length) {
      const strap = info.over[0];
      add(shoe, new THREE.CircleGeometry(info.badge / 2, 40), badgeMaterial, strap.x, top - 0.02 + strap.height + strap.pad / 2 + 0.004, 0)
        .rotation.x = -Math.PI / 2;
    }

    // a buckle on the outer side of the last strap
    if (info.buckle) {
      const strap = info.over.at(-1);
      const z = (0.3 * 0.99) * side;
      const buckle = add(shoe, new THREE.BoxGeometry(strap.width * 0.9, 0.14, 0.04), hardwareMaterial, strap.x - strap.tilt * side, top + 0.07, z * 1.1);
      buckle.rotation.x = 0.2 * side;
    }

    // a strap around the heel
    if (info.heel) {
      const heel = info.heel;
      const path = [];
      const edge = 0.3;
      for (let i = 0; i <= 12; i++) {
        const u = i / 12;
        const angle = Math.PI * (u - 0.5);           // from the outer side, round the back, to the inner side
        const x = heel.reach + (heel.x - heel.reach) * Math.cos(angle) ** 0.7;
        const z = edge * Math.sin(-angle) * side;
        path.push([x, top + heel.width / 2 - 0.02 + heel.rise * Math.cos(angle) ** 2, z]);
      }
      if (side < 0) path.reverse();
      add(shoe, ribbon(path, heel.width, heel.pad, Y), strapMaterial);
      for (const end of [path[0], path.at(-1)]) {
        add(shoe, new THREE.SphereGeometry(0.045, 16, 12), hardwareMaterial, end[0], end[1], end[2]);
      }
    }

    // the toe box of the clog: the front half of a dome, open at the back so the foot can slide in
    if (info.dome) {
      const cx = 0.1;       // where the opening is
      const rx = 0.9;       // how far the toe box reaches forward
      const ry = 0.5;       // how high it is
      const rz = 0.36;      // half of its width
      const base = top - 0.02;
      const dome = new THREE.SphereGeometry(1, 48, 24, Math.PI / 2, Math.PI, 0, Math.PI / 2);
      const mesh = add(shoe, dome, strapMaterial, cx, base, 0);
      mesh.scale.set(rx, ry, rz);

      // a rolled edge around the opening
      const edge = new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => {
        const angle = Math.PI * i / 24;
        return new THREE.Vector3(cx, base + ry * Math.sin(angle), rz * Math.cos(angle));
      }));
      add(shoe, new THREE.TubeGeometry(edge, 48, 0.03, 10), strapMaterial);

      // holes along both sides, like a real clog. each one sits on the curve of the dome.
      for (const z of [-1, 1]) {
        for (const [x, y] of [[0.3, 0.16], [0.5, 0.2], [0.7, 0.17], [0.4, 0.31], [0.6, 0.31], [0.85, 0.12]]) {
          const u = (x - cx) / rx;
          const v = y / ry;
          const reach = rz * Math.sqrt(Math.max(0, 1 - u * u - v * v));
          const hole = add(shoe, new THREE.CylinderGeometry(0.03, 0.03, 0.02, 16), holeMaterial, x, base + y, z * (reach + 0.004));
          hole.rotation.x = Math.PI / 2;
        }
      }

      // the $ badge on top of the toe box, lying along the curve
      const u = 0.35;
      const lift = Math.sqrt(1 - u * u);
      const badgeOnDome = add(shoe, new THREE.CircleGeometry(info.badge / 2, 40), badgeMaterial,
        cx + rx * u, base + ry * lift + 0.012, 0);
      badgeOnDome.rotation.order = 'ZXY';
      badgeOnDome.rotation.set(-Math.PI / 2, 0, -Math.atan((u / rx) / (lift / ry)));
    }
    return shoe;
  }

  let built = '';
  function build(name) {
    meshes.forEach(mesh => mesh.geometry.dispose());
    meshes.length = 0;
    pair.clear();
    const info = MODELS[name];
    const right = buildShoe(info, 1);
    const left = buildShoe(info, -1);
    right.position.set(0.14, -info.sole / 2, 0.62);
    left.position.set(-0.14, -info.sole / 2, -0.62);
    pair.add(right, left);
  }

  const goal = new THREE.Color();
  let first = true;
  let seenPersonal = null;
  let seenFonts = false;
  let seenHardware = '';

  function update(delta, config) {
    const speed = first ? 1 : 1 - Math.exp(-delta * 6);
    first = false;
    pair.rotation.y = config.still ? -0.55 : 0;     // the home page picture is taken at an angle
    if (built !== config.model) {
      built = config.model;
      build(built);
    }
    materials.forEach((mat, i) => {
      mat.color.lerp(goal.set(config.colours[i]), speed);
      const [roughness, metalness] = FINISHES[config.finishes[i]];
      mat.roughness += (roughness - mat.roughness) * speed;
      mat.metalness += (metalness - mat.metalness) * speed;
    });
    badgeMaterial.color.lerp(goal.set(config.colours[3]), speed);

    const personal = config.personal || NO_PERSONAL;
    if (personal !== seenPersonal || fontsReady() !== seenFonts || config.colours[3] !== seenHardware) {
      seenPersonal = personal;
      seenFonts = fontsReady();
      seenHardware = config.colours[3];
      paintPrint(config.colours[3], personal);
    }
  }

  root.scale.setScalar(0.95);
  return { mesh: root, update };
}