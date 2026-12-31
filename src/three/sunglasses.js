import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { mark } from './logo.js';
import { FRAMES, LENSES } from '../data/sunglasses.js';
import { NO_PERSONAL, isPersonal } from '../data/personal.js';
import { drawPersonal, fontsReady } from './personal.js';

// Each model: the outline of one lens as [x, y] points, and how the frame is made.
// rim: width of the frame around the lens (0 means a thin wire). depth: how thick the frame is.
const MODELS = {
  Aviator: {
    shape: [[-0.5, 0.3], [0, 0.38], [0.45, 0.34], [0.56, 0.08], [0.45, -0.3], [0.1, -0.48], [-0.25, -0.4], [-0.48, -0.1]],
    rim: 0, wire: 0.02, arm: 0.03, double: true,
  },
  Sovereign: {
    shape: [[-0.52, 0.34], [0, 0.38], [0.52, 0.36], [0.55, 0.05], [0.46, -0.3], [0, -0.36], [-0.44, -0.3], [-0.53, 0.02]],
    rim: 0.09, depth: 0.1, arm: 0.055,
  },
  Halo: {
    shape: Array.from({ length: 10 }, (_, i) => [Math.cos(i * 0.628) * 0.45, Math.sin(i * 0.628) * 0.45]),
    rim: 0, wire: 0.022, arm: 0.03,
  },
  'Cat-eye': {
    shape: [[-0.48, 0.18], [-0.2, 0.33], [0.3, 0.38], [0.6, 0.47], [0.62, 0.28], [0.5, -0.08], [0.22, -0.32], [-0.2, -0.34], [-0.46, -0.12]],
    rim: 0.06, depth: 0.08, arm: 0.04,
  },
  Wayfarer: {
    shape: [[-0.5, 0.3], [-0.1, 0.37], [0.4, 0.4], [0.57, 0.33], [0.56, -0.04], [0.4, -0.3], [0, -0.33], [-0.4, -0.27], [-0.5, 0]],
    rim: 0.075, depth: 0.09, arm: 0.055,
  },
  Prism: {
    shape: (() => {   // a hexagon with softly rounded corners
      const corners = Array.from({ length: 6 }, (_, i) => [Math.cos(i * Math.PI / 3) * 0.5, Math.sin(i * Math.PI / 3) * 0.5]);
      const points = [];
      corners.forEach((a, i) => {
        const b = corners[(i + 1) % 6];
        for (const t of [0.2, 0.8]) points.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      });
      return points;
    })(),
    rim: 0, wire: 0.024, arm: 0.03,
  },
  Panto: {
    shape: Array.from({ length: 12 }, (_, i) => [Math.cos(i * Math.PI / 6) * 0.47, Math.sin(i * Math.PI / 6) * 0.44 - 0.02]),
    rim: 0.055, depth: 0.08, arm: 0.04,
  },
  Regent: {
    shape: [[-0.5, 0.34], [0.46, 0.34], [0.54, 0.3], [0.54, -0.26], [0.46, -0.34], [-0.46, -0.34], [-0.54, -0.28], [-0.54, 0.28]],
    rim: 0, wire: 0.022, arm: 0.03, double: true, brow: 0.36,
  },
  Shield: {
    single: true, bend: 0.17, armX: 1.32,
    shape: [[-1.3, 0.26], [-0.65, 0.44], [0, 0.47], [0.65, 0.44], [1.3, 0.26], [1.24, -0.12], [0.72, -0.4], [0, -0.33], [-0.72, -0.4], [-1.24, -0.12]],
    rim: 0.04, depth: 0.07, arm: 0.045,
  },
};
export const REAL_MODEL = 'Riviera';

function texture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

// the real glasses model is downloaded once and shared
let downloading;
const download = () => (downloading ||= new GLTFLoader().loadAsync('/sunglasses/riviera.glb'));

export function createSunglasses() {
  const root = new THREE.Group();
  const glasses = new THREE.Group();     // the shapes we build ourselves
  glasses.position.z = 0.55;             // centre it, so it turns nicely
  const real = new THREE.Group();        // the real model
  real.visible = false;
  root.add(glasses, real);

  // ---- materials ----
  // tortoiseshell: dark brown with amber clouds
  const tortoise = texture(512, 512, ctx => {
    ctx.fillStyle = '#2c1405';
    ctx.fillRect(0, 0, 512, 512);
    if ('filter' in ctx) ctx.filter = 'blur(14px)';
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 46; i++) {
      ctx.fillStyle = ['#a35a18', '#d28b2c', '#7a3a0e', '#e8b04a'][i % 4];
      ctx.globalAlpha = 0.55 + random() * 0.4;
      ctx.beginPath();
      ctx.ellipse(random() * 512, random() * 512, 18 + random() * 54, 10 + random() * 36, random() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
  tortoise.wrapS = tortoise.wrapT = THREE.RepeatWrapping;

  const frameMaterial = new THREE.MeshPhysicalMaterial({ color: '#e2bd6f', metalness: 1, roughness: 0.2 });
  const tipMaterial = new THREE.MeshPhysicalMaterial({ color: '#e2bd6f', metalness: 0, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 });

  // real glass: it bends the light and picks up reflections
  const lensMaterial = new THREE.MeshPhysicalMaterial({
    color: '#55565f', transmission: 1, thickness: 0.1, ior: 1.5, roughness: 0.03, metalness: 0,
    attenuationColor: new THREE.Color('#55565f'), attenuationDistance: 0.1,
    side: THREE.DoubleSide, envMapIntensity: 1.6,
    iridescenceIOR: 1.7, iridescenceThicknessRange: [120, 420],
  });
  const padMaterial = new THREE.MeshPhysicalMaterial({ transparent: true, opacity: 0.4, roughness: 0.1, transmission: 0 });

  // lens fades from dark at the top to clear at the bottom
  const fade = texture(8, 256, ctx => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, '#5a5a5a');
    gradient.addColorStop(1, '#fff');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 8, 256);
  });
  fade.colorSpace = THREE.NoColorSpace;

  const badgeMaterial = new THREE.MeshStandardMaterial({
    transparent: true, metalness: 0.4, roughness: 0.3,
    map: texture(256, 256, ctx => {
      ctx.fillStyle = '#14110b';
      ctx.beginPath();
      ctx.arc(128, 128, 126, 0, Math.PI * 2);
      ctx.fill();
      mark(ctx, 128, 128, 205, '#f0d592');
    }),
  });
  const etchMaterial = new THREE.MeshBasicMaterial({
    transparent: true, opacity: 0.75, depthWrite: false,
    map: texture(256, 256, ctx => mark(ctx, 128, 128, 250)),
  });

  // the owner's name or signature
  const nameCanvas = document.createElement('canvas');
  nameCanvas.width = 1024;
  nameCanvas.height = 160;
  const nameTexture = new THREE.CanvasTexture(nameCanvas);
  nameTexture.colorSpace = THREE.SRGBColorSpace;
  nameTexture.anisotropy = 8;
  const nameMaterial = new THREE.MeshBasicMaterial({
    map: nameTexture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  });
  let armTags = [];
  let lensTags = [];
  const show = { arm: false, lens: false };

  const add = (geometry, material, x = 0, y = 0, z = 0, parent = glasses) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const curve = points => new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));

  // gently curve the front, like real glasses, and smooth the shading
  function finish(geometry, bend, uv) {
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      position.setZ(i, position.getZ(i) - bend * position.getX(i) ** 2);
    }
    if (uv) {
      geometry.deleteAttribute('normal');
      geometry.deleteAttribute('uv');
      geometry = mergeVertices(geometry, 1e-4);
      const p = geometry.attributes.position;
      const map = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) { map[i * 2] = p.getX(i) * 0.6; map[i * 2 + 1] = p.getY(i) * 0.6; }
      geometry.setAttribute('uv', new THREE.BufferAttribute(map, 2));
    }
    geometry.computeVertexNormals();
    return geometry;
  }

  // points of the lens outline, and the same line pushed outwards by "width"
  function outline(points, width) {
    const line = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), true).getPoints(140);
    line.pop();
    let area = 0;
    line.forEach((p, i) => { const q = line[(i + 1) % line.length]; area += p.x * q.y - q.x * p.y; });
    const turn = area > 0 ? 1 : -1;   // which side is outside
    const outer = line.map((p, i) => {
      const a = line[(i + line.length - 1) % line.length];
      const b = line[(i + 1) % line.length];
      const tangent = new THREE.Vector2(b.x - a.x, b.y - a.y).normalize();
      return new THREE.Vector2(p.x + tangent.y * turn * width, p.y - tangent.x * turn * width);
    });
    return { inner: line.map(p => new THREE.Vector2(p.x, p.y)), outer };
  }

  function nameTag(parent, x, y, z, width, height, rotationY, list) {
    const tag = add(new THREE.PlaneGeometry(width, height), nameMaterial, x, y, z, parent);
    tag.rotation.y = rotationY;
    list.push(tag);
    return tag;
  }

  // a new model needs new shapes
  function build(name) {
    const info = MODELS[name];
    glasses.children.forEach(child => child.geometry.dispose());
    glasses.clear();
    armTags = [];
    lensTags = [];
    const bend = info.bend ?? 0.07;
    const eyes = info.single ? [0] : [-1, 1];
    const armX = info.armX ?? 1.2;
    const armZ = -bend * armX ** 2;
    const depth = info.depth ?? 0.06;

    for (const side of eyes) {
      const centre = info.single ? 0 : 0.66;
      const points = info.shape.map(([x, y]) => [side * (x + centre) || x, y]);
      const { inner, outer } = outline(points, info.rim || info.wire || 0.02);

      // the glass
      const lens = new THREE.ShapeGeometry(new THREE.Shape(outline(points, 0.012).outer), 24);
      const p = lens.attributes.position;
      let lowest = Infinity;
      let highest = -Infinity;
      for (let i = 0; i < p.count; i++) { lowest = Math.min(lowest, p.getY(i)); highest = Math.max(highest, p.getY(i)); }
      const shade = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) { shade[i * 2] = 0.5; shade[i * 2 + 1] = (p.getY(i) - lowest) / (highest - lowest); }
      lens.setAttribute('uv', new THREE.BufferAttribute(shade, 2));
      add(finish(lens, bend), lensMaterial);

      // the frame around it
      if (info.rim) {
        const shape = new THREE.Shape(outer);
        shape.holes.push(new THREE.Path(inner));
        const rim = new THREE.ExtrudeGeometry(shape, {
          depth, bevelEnabled: true, bevelSize: Math.min(0.03, info.rim * 0.3), bevelThickness: depth * 0.35, bevelSegments: 5, curveSegments: 1,
        });
        rim.translate(0, 0, -depth / 2);
        add(finish(rim, bend, true), frameMaterial);
      } else {
        const wire = new THREE.CatmullRomCurve3(inner.map(q => new THREE.Vector3(q.x, q.y, 0)), true);
        add(finish(new THREE.TubeGeometry(wire, 200, info.wire, 16, true), bend), frameMaterial);
      }

      // arm with a hinge
      const sign = side || 1;
      const arm = curve([[sign * armX, 0.2, armZ], [sign * (armX + 0.12), 0.22, armZ - 0.35], [sign * (armX + 0.1), 0.2, -1.35],
        [sign * (armX + 0.04), 0.02, -1.8], [sign * (armX - 0.02), -0.32, -2.02]]);
      add(new THREE.TubeGeometry(arm, 90, info.arm, 14), frameMaterial);
      add(new THREE.BoxGeometry(0.07, Math.max(0.1, info.arm * 2.2), 0.14), frameMaterial, sign * (armX + 0.03), 0.2, armZ - 0.04);

      // the $ badge, and the owner's name, on the outside of the arm
      const outside = p => p.x + sign * (info.arm + 0.004);
      const badge = arm.getPointAt(0.14);
      add(new THREE.PlaneGeometry(0.2, 0.2), badgeMaterial, outside(badge), badge.y, badge.z).rotation.y = sign * (Math.PI / 2);
      const spot = arm.getPointAt(0.5);
      nameTag(glasses, outside(spot), spot.y, spot.z, 0.95, 0.148, sign * (Math.PI / 2), armTags);

      // nose pad
      if (!info.single) add(new THREE.SphereGeometry(0.06, 16, 12), padMaterial, side * 0.2, -0.17, -0.16).scale.set(0.6, 1.3, 0.5);
    }

    // the bridge over the nose
    const thick = info.rim ? depth * 0.5 : info.wire * 0.9;
    const bridge = (y, z) => add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.19, y, -0.01), new THREE.Vector3(0, y + 0.13, z), new THREE.Vector3(0.19, y, -0.01),
    ), 40, thick, 12), frameMaterial);
    if (!info.single) {
      bridge(0.1, 0.03);
      if (info.double) bridge(info.brow ?? 0.33, 0);
    }
    if (info.single) {
      // a pair of nose pads under the shield
      for (const side of [-1, 1]) add(new THREE.SphereGeometry(0.06, 16, 12), padMaterial, side * 0.1, -0.2, -0.18).scale.set(0.6, 1.3, 0.5);
    }

    // the $ etched on the lens, and the owner's name on the other lens
    const etchX = info.single ? 0.95 : 1;
    add(new THREE.PlaneGeometry(0.13, 0.13), etchMaterial, etchX, 0.2, -bend * etchX ** 2 + 0.014)
      .rotation.y = Math.atan(2 * bend * etchX);   // lie along the curve of the lens
    const nameX = info.single ? -0.75 : -0.72;
    nameTag(glasses, nameX, -0.24, -bend * nameX ** 2 + 0.016, 0.56, 0.088, Math.atan(2 * bend * nameX), lensTags);
  }

  // ---- the real model ----
  const SCALE = 17;
  let realReady = false;
  download().then(gltf => {
    const model = gltf.scene.clone(true);
    model.scale.setScalar(SCALE);
    model.position.set(0, -0.029 * SCALE, 1.35);
    model.traverse(object => {
      if (!object.isMesh) return;
      const kind = object.material.name;
      const geometry = object.geometry;
      if (kind === 'lens_interior') { object.visible = false; return; }
      if (kind === 'lens_exterior') {
        // shade from the bottom of the lens to the top
        geometry.computeBoundingBox();
        const { min, max } = geometry.boundingBox;
        const p = geometry.attributes.position;
        const shade = new Float32Array(p.count * 2);
        for (let i = 0; i < p.count; i++) { shade[i * 2] = 0.5; shade[i * 2 + 1] = (p.getZ(i) - min.z) / (max.z - min.z); }
        geometry.setAttribute('uv', new THREE.BufferAttribute(shade, 2));
        object.material = lensMaterial;
        return;
      }
      if (kind === 'nose_pads') { object.material = padMaterial; return; }
      // frame, hinges and ear tips take the chosen colour
      if (!geometry.attributes.uv) {
        const p = geometry.attributes.position;
        const map = new Float32Array(p.count * 2);
        for (let i = 0; i < p.count; i++) { map[i * 2] = p.getX(i) * 12; map[i * 2 + 1] = p.getZ(i) * 12; }
        geometry.setAttribute('uv', new THREE.BufferAttribute(map, 2));
      }
      object.material = kind === 'earhooks' ? tipMaterial : frameMaterial;
    });
    real.add(model);

    // the $ badge and the owner's name, on the outside of each ear piece
    for (const sign of [-1, 1]) {
      const x = sign * (0.0756 * SCALE) + 0;
      const y = 0.017 * SCALE - 0.029 * SCALE;
      add(new THREE.PlaneGeometry(0.16, 0.16), badgeMaterial, x + sign * 0.006, y, 1.35 - 0.065 * SCALE, real)
        .rotation.y = sign * (Math.PI / 2);
      nameTag(real, x + sign * 0.006, y, 1.35 - 0.108 * SCALE, 0.7, 0.11, sign * (Math.PI / 2), realTags);
    }
    realReady = true;
  });
  const realTags = [];

  // ---- changing things ----
  const goal = new THREE.Color();
  let model = '';
  let style = '';
  let acetate = null;
  let first = true;
  let seenPersonal = null;
  let seenFonts = false;

  function paintName(personal) {
    const ctx = nameCanvas.getContext('2d');
    ctx.clearRect(0, 0, nameCanvas.width, nameCanvas.height);
    const named = isPersonal(personal);
    show.arm = named && personal.places.arm !== false;
    show.lens = named && personal.places.lens !== false;
    if (named) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';   // a soft shadow keeps it readable on any frame
      ctx.shadowBlur = 10;
      drawPersonal(ctx, personal, 512, 80, 980, 140);
    }
    nameTexture.needsUpdate = true;
  }

  function applyStyle(name) {
    lensMaterial.transmissionMap = name === 'Gradient' ? fade : null;
    lensMaterial.transmission = name === 'Mirror' ? 0.08 : 1;
    lensMaterial.metalness = name === 'Mirror' ? 1 : 0;
    lensMaterial.roughness = name === 'Mirror' ? 0.05 : 0.03;
    lensMaterial.iridescence = name === 'Mirror' ? 0.85 : 0;
    lensMaterial.attenuationDistance = name === 'Solid' ? 0.05 : 0.1;
    lensMaterial.needsUpdate = true;
  }

  function update(delta, config) {
    const speed = first ? 1 : 1 - Math.exp(-delta * 6);
    first = false;

    if (model !== config.model) {
      model = config.model;
      if (model !== REAL_MODEL) build(model);
    }
    const isReal = model === REAL_MODEL && realReady;
    real.visible = isReal;
    glasses.visible = model !== REAL_MODEL;

    if (style !== config.style) {
      style = config.style;
      applyStyle(style);
    }

    // Tortoise is glossy patterned acetate, the others are polished metal
    const wantAcetate = config.frame === 'Tortoise';
    if (acetate !== wantAcetate) {
      acetate = wantAcetate;
      frameMaterial.map = wantAcetate ? tortoise : null;
      tipMaterial.map = wantAcetate ? tortoise : null;
      frameMaterial.needsUpdate = true;
      tipMaterial.needsUpdate = true;
    }
    const colour = FRAMES[config.frame];
    frameMaterial.color.lerp(goal.set(colour), speed);
    tipMaterial.color.lerp(goal.set(colour), speed);
    frameMaterial.metalness += ((wantAcetate ? 0.05 : 1) - frameMaterial.metalness) * speed;
    frameMaterial.roughness += ((wantAcetate ? 0.16 : 0.2) - frameMaterial.roughness) * speed;
    frameMaterial.clearcoat += ((wantAcetate ? 1 : 0) - frameMaterial.clearcoat) * speed;
    tipMaterial.metalness += ((wantAcetate ? 0.05 : 0.15) - tipMaterial.metalness) * speed;

    const lens = goal.set(LENSES[config.lens]);
    lensMaterial.color.lerp(lens, speed);
    lensMaterial.attenuationColor.lerp(lens, speed);

    const personal = config.personal || NO_PERSONAL;
    if (personal !== seenPersonal || fontsReady() !== seenFonts) {
      seenPersonal = personal;
      seenFonts = fontsReady();
      paintName(personal);
    }
    for (const tag of armTags) tag.visible = show.arm;
    for (const tag of realTags) tag.visible = show.arm;
    for (const tag of lensTags) tag.visible = show.lens;
  }

  root.scale.setScalar(0.82);
  return { mesh: root, update };
}