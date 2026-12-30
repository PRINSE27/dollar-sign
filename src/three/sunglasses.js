import * as THREE from 'three';
import { mark } from './logo.js';
import { FRAMES, LENSES } from '../data/sunglasses.js';

// outline of one lens for each model, as [x, y] points
const SHAPES = {
  Aviator: [[-0.5, 0.3], [0, 0.38], [0.45, 0.34], [0.56, 0.08], [0.45, -0.3], [0.1, -0.48], [-0.25, -0.4], [-0.48, -0.1]],
  Sovereign: [[-0.52, 0.34], [0, 0.38], [0.52, 0.36], [0.55, 0.05], [0.46, -0.3], [0, -0.36], [-0.44, -0.3], [-0.53, 0.02]],
  Halo: Array.from({ length: 10 }, (_, i) => [Math.cos(i * 0.628) * 0.45, Math.sin(i * 0.628) * 0.45]),
};
// a hexagon with softly rounded corners, for the Prism
const hexagon = (() => {
  const corners = Array.from({ length: 6 }, (_, i) => [Math.cos(i * Math.PI / 3) * 0.5, Math.sin(i * Math.PI / 3) * 0.5]);
  const points = [];
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % 6];
    for (const t of [0.2, 0.8]) points.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  });
  return points;
})();
SHAPES['Cat-eye'] = [[-0.48, 0.18], [-0.2, 0.33], [0.3, 0.38], [0.6, 0.47], [0.62, 0.28], [0.5, -0.08], [0.22, -0.32], [-0.2, -0.34], [-0.46, -0.12]];
SHAPES.Wayfarer = [[-0.5, 0.3], [-0.1, 0.37], [0.4, 0.4], [0.57, 0.33], [0.56, -0.04], [0.4, -0.3], [0, -0.33], [-0.4, -0.27], [-0.5, 0]];
SHAPES.Prism = hexagon;
const THICKNESS = { Aviator: 0.024, Sovereign: 0.072, Halo: 0.034, 'Cat-eye': 0.03, Wayfarer: 0.078, Prism: 0.03 };
const CHUNKY = ['Sovereign', 'Wayfarer'];   // models with thick arms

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

export function createSunglasses() {
  const root = new THREE.Group();
  const glasses = new THREE.Group();
  glasses.position.z = 0.55;   // centre it, so it turns nicely
  root.add(glasses);

  const frameMaterial = new THREE.MeshStandardMaterial({ color: '#e2bd6f', metalness: 1, roughness: 0.22 });
  const lensMaterial = new THREE.MeshStandardMaterial({
    transparent: true, roughness: 0.04, side: THREE.DoubleSide, envMapIntensity: 2,
  });
  const padMaterial = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.35, roughness: 0.1 });

  // fades the lens from dark at the top to lighter at the bottom
  const fade = texture(8, 256, ctx => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, '#fff');
    gradient.addColorStop(1, '#999');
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
    transparent: true, opacity: 0.75,
    map: texture(256, 256, ctx => mark(ctx, 128, 128, 250)),
  });

  const add = (geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    glasses.add(mesh);
    return mesh;
  };
  const curve = points => new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));

  // gently curve the front, like real glasses
  function bend(geometry) {
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      position.setZ(i, position.getZ(i) - 0.07 * position.getX(i) ** 2);
    }
    geometry.computeVertexNormals();
    return geometry;
  }

  // a new model needs new shapes
  function build(model) {
    glasses.children.forEach(child => child.geometry.dispose());
    glasses.clear();
    const thick = THICKNESS[model];

    for (const side of [-1, 1]) {
      const rim = new THREE.CatmullRomCurve3(
        SHAPES[model].map(([x, y]) => new THREE.Vector3(side * (x + 0.66), y, 0)), true);

      const lens = new THREE.ShapeGeometry(new THREE.Shape(rim.getPoints(100).map(p => new THREE.Vector2(p.x, p.y))), 24);
      const uv = lens.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, lens.attributes.position.getY(i) + 0.5);

      add(bend(lens), lensMaterial);
      add(bend(new THREE.TubeGeometry(rim, 160, thick, 16, true)), frameMaterial);

      // arm
      const arm = curve([[side * 1.2, 0.2, -0.1], [side * 1.33, 0.22, -0.45], [side * 1.3, 0.2, -1.35],
        [side * 1.24, 0.02, -1.8], [side * 1.18, -0.32, -2.02]]);
      add(new THREE.TubeGeometry(arm, 80, CHUNKY.includes(model) ? 0.055 : 0.03, 12), frameMaterial);

      // $ badge on the arm and nose pad
      add(new THREE.PlaneGeometry(0.2, 0.2), badgeMaterial, side * 1.385, 0.215, -0.48)
        .rotation.y = side * (Math.PI / 2 + 0.02);
      add(new THREE.SphereGeometry(0.06, 16, 12), padMaterial, side * 0.2, -0.17, -0.16)
        .scale.set(0.6, 1.3, 0.5);
    }

    const bridge = (y, z) => add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.19, y, -0.01), new THREE.Vector3(0, y + 0.13, z), new THREE.Vector3(0.19, y, -0.01),
    ), 40, thick * 0.85, 12), frameMaterial);
    bridge(0.1, 0.03);
    if (model === 'Aviator') bridge(0.33, 0);

    add(new THREE.PlaneGeometry(0.13, 0.13), etchMaterial, 1, 0.2, -0.055);   // $ on the lens
  }

  const goal = new THREE.Color();
  let model = '';
  let style = '';
  let first = true;

  function update(delta, config) {
    const speed = first ? 1 : 1 - Math.exp(-delta * 6);
    first = false;

    if (model !== config.model) {
      model = config.model;
      build(model);
    }
    if (style !== config.style) {
      style = config.style;
      lensMaterial.alphaMap = style === 'Gradient' ? fade : null;
      lensMaterial.opacity = style === 'Solid' ? 0.9 : style === 'Mirror' ? 0.97 : 1;
      lensMaterial.metalness = style === 'Mirror' ? 1 : 0.65;
      lensMaterial.needsUpdate = true;
    }
    frameMaterial.color.lerp(goal.set(FRAMES[config.frame]), speed);
    // Tortoise is glossy acetate, the others are polished metal
    const acetate = config.frame === 'Tortoise';
    frameMaterial.metalness += ((acetate ? 0.05 : 1) - frameMaterial.metalness) * speed;
    frameMaterial.roughness += ((acetate ? 0.18 : 0.22) - frameMaterial.roughness) * speed;
    lensMaterial.color.lerp(goal.set(LENSES[config.lens]), speed);
  }

  root.scale.setScalar(0.82);
  return { mesh: root, update };
}