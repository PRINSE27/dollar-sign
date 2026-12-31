import * as THREE from 'three';
import { heelLogo, sideLogo, soleLogo } from './logo.js';
import { HEIGHTS, FINISHES, MODELS } from '../data/sneakers.js';
import { NO_PERSONAL, isPersonal } from '../data/personal.js';
import { drawPersonal, fontsReady } from './personal.js';

// Turns the downloaded model into the Dollar $ign shoe
export function createShoe(model) {
  let source;
  model.traverse(object => { if (object.isMesh) source = object; });

  const geometry = source.geometry.clone();
  geometry.center();
  const position = geometry.attributes.position;
  const base = position.array.slice();            // the original low-top shape
  geometry.setAttribute('rest', new THREE.BufferAttribute(base, 3));
  geometry.setAttribute('restN', geometry.attributes.normal.clone());
  const partOf = findParts(geometry, base);
  geometry.setAttribute('part', new THREE.BufferAttribute(partOf, 1));

  // the name or signature printed along the midsole
  const nameCanvas = document.createElement('canvas');
  nameCanvas.width = 1792;
  nameCanvas.height = 256;
  const nameTexture = new THREE.CanvasTexture(nameCanvas);
  nameTexture.colorSpace = THREE.SRGBColorSpace;
  nameTexture.anisotropy = 8;

  const uniforms = {
    nameT: { value: nameTexture },
    nameInk: { value: new THREE.Color('#d4af6a') },
    nameOn: { value: 0 },
    partColor: { value: Array.from({ length: 8 }, () => new THREE.Color()) },
    partFinish: { value: Array.from({ length: 8 }, () => new THREE.Vector3(0.5, 0, 0.35)) },
    heelT: { value: heelLogo() },
    sideT: { value: sideLogo() },
    soleT: { value: soleLogo() },
  };

  const old = source.material;
  const material = new THREE.MeshStandardMaterial({
    map: old.map,
    normalMap: old.normalMap,
    normalScale: old.normalScale,
    roughnessMap: old.roughnessMap,
    metalnessMap: old.metalnessMap,
  });

  // Small additions to the three.js shader: colour and finish per part, and the logos
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);

    shader.vertexShader = `
      attribute float part;
      attribute vec3 rest, restN;
      varying vec3 vRest, vRestN;
      varying float vPart;
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vPart = part; vRest = rest; vRestN = restN;
    `);

    shader.fragmentShader = `
      uniform vec3 partColor[8];
      uniform vec3 partFinish[8];
      uniform sampler2D heelT, sideT, soleT, nameT;
      uniform vec3 nameInk;
      uniform float nameOn;
      varying vec3 vRest, vRestN;
      varying float vPart;
      float decal(sampler2D t, vec2 q) {
        float inside = step(0., q.x) * step(q.x, 1.) * step(0., q.y) * step(q.y, 1.);
        return inside * texture2D(t, clamp(q, 0., 1.)).a;
      }
    ` + shader.fragmentShader
      .replace('#include <map_fragment>', `
        if (vPart > 8.5) discard;   // remove the old side stripes

        vec3 tx = texture2D(map, vMapUv).rgb;
        float light = pow(max(dot(tx, vec3(.299, .587, .114)), 0.), .4545);
        float top = max(tx.r, max(tx.g, tx.b));
        float sat = (top - min(tx.r, min(tx.g, tx.b))) / (top + .0001);

        int k = int(vPart + .5);
        float ref = vPart < .5 ? .42 : vPart < 1.5 ? .21 : .22;
        if (vPart < .5 && sat < .45) { k = 7; ref = .21; }   // collar
        bool isSole = vPart > 1.5 && vPart < 2.5;
        vec3 finish = partFinish[k];
        float detail = isSole ? 1. : clamp(light / ref, .55, 1.35);
        diffuseColor.rgb = partColor[k] * mix(1., detail, finish.z);

        float logo = 0.;
        if (vPart < 1.5) {
          float side = vRestN.z > 0. ? 1. : -1.;
          logo = decal(sideT, vec2(.5 + side * (vRest.x + .09) / .62, .5 + (vRest.y + .13) / .22))
                 * step(.45, abs(vRestN.z)) * step(0., vRest.z * vRestN.z);
          logo = max(logo, decal(heelT, vec2(.5 + vRest.z / .17, .5 + (vRest.y + .07) / .17))
                 * step(.6, -vRestN.x) * step(vRest.x, -.7));
        }
        if (isSole) {
          logo = decal(soleT, vec2(.5 + (vRest.x - .05) / 1.3, .5 + vRest.z / .325))
                 * step(.6, -vRestN.y);
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, partColor[4], logo);

        // the name or signature along both sides of the midsole
        float nameMask = 0.;
        if (isSole) {
          float sd = vRestN.z > 0. ? 1. : -1.;
          nameMask = decal(nameT, vec2(.5 + sd * (vRest.x - .05) / 1.4, .5 + (vRest.y + .415) / .16))
                     * step(.6, abs(vRestN.z)) * nameOn;
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, nameInk, nameMask);
        float ink = max(logo, nameMask);
      `)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(finish.x, partFinish[4].x, ink);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix(finish.y, partFinish[4].y, ink);');
  };

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;

  // ---- smooth changes ----
  const goal = new THREE.Color();
  const goalFinish = new THREE.Vector3();
  const shape = { lift: 0, sole: 0, width: 1, soleWidth: 1, spring: 0 };
  let first = true;
  let seenPersonal = null;
  let seenFonts = false;

  // repaint the midsole print when the personalisation (or the fonts) changed
  function paintName(personal) {
    const ctx = nameCanvas.getContext('2d');
    ctx.clearRect(0, 0, nameCanvas.width, nameCanvas.height);
    const wanted = isPersonal(personal) && personal.places.midsole !== false;
    uniforms.nameOn.value = wanted ? 1 : 0;
    if (wanted) drawPersonal(ctx, personal, 896, 128, 1700, 200);
    nameTexture.needsUpdate = true;
  }

  const smooth = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  // the original sole goes from -0.514 up to -0.22
  const SOLE_BOTTOM = -0.514;
  const SOLE_HEIGHT = 0.294;

  // raise the ankle for mid and high tops, and reshape the sole and body for each model
  function reshape() {
    const pos = position.array;
    for (let i = 0; i < pos.length; i += 3) {
      const x = base[i];
      const y = base[i + 1];
      const isSole = partOf[i / 3] === 2;
      const back = smooth(0.22, -0.4, x);
      const upward = partOf[i / 3] === 5 ? 1 : smooth(-0.14, 0.22, y);

      // thicker or thinner sole: stretch the sole, and carry the rest of the shoe with it
      // the lower edge of the upper sits inside the sole, so it follows the sole
      const stretched = SOLE_BOTTOM + (y - SOLE_BOTTOM) * (1 + shape.sole);
      const carried = y + SOLE_HEIGHT * shape.sole;
      const inside = 1 - smooth(-0.383, -0.22, y);
      let newY = isSole ? stretched : carried + (stretched - carried) * inside;
      newY -= SOLE_HEIGHT * shape.sole * 0.5;              // keep the shoe centred
      newY += shape.spring * smooth(0.4, 1, x) ** 2;        // curve the toe up

      pos[i + 1] = newY + shape.lift * back * upward;
      pos[i + 2] = base[i + 2] * (isSole ? shape.soleWidth : shape.width)
        * (1 - shape.lift * 0.22 * back * smooth(0, 0.25, y));
    }
    position.needsUpdate = true;
    geometry.computeVertexNormals();
  }

  function update(delta, config) {
    const speed = first ? 1 : 1 - Math.exp(-delta * 6);
    first = false;
    config.colours.forEach((colour, i) => uniforms.partColor.value[i].lerp(goal.set(colour), speed));
    config.finishes.forEach((name, i) => uniforms.partFinish.value[i].lerp(goalFinish.fromArray(FINISHES[name]), speed));

    const personal = config.personal || NO_PERSONAL;
    if (personal !== seenPersonal || fontsReady() !== seenFonts) {
      seenPersonal = personal;
      seenFonts = fontsReady();
      paintName(personal);
    }
    uniforms.nameInk.value.lerp(goal.set(personal.ink), speed);

    const model = MODELS[config.model] || MODELS.Sovereign;
    const target = { ...model, lift: HEIGHTS[config.height].lift };
    let moved = false;
    for (const key of Object.keys(shape)) {
      if (Math.abs(target[key] - shape[key]) > 0.001) {
        shape[key] += (target[key] - shape[key]) * speed;
        moved = true;
      }
    }
    if (moved) reshape();
  }

  return { mesh, update };
}

// The model is one mesh made of separate pieces. Group the pieces into parts.
function findParts(geometry, base) {
  const index = geometry.index.array;
  const count = base.length / 3;

  const seen = new Map();
  const weld = [];
  for (let i = 0; i < count; i++) {
    const key = [0, 1, 2].map(j => base[i * 3 + j].toFixed(5)).join();
    if (!seen.has(key)) seen.set(key, i);
    weld[i] = seen.get(key);
  }

  const parent = Int32Array.from({ length: count }, (_, i) => i);
  const find = x => {
    while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; }
    return x;
  };
  for (let i = 0; i < index.length; i += 3) {
    const a = find(weld[index[i]]);
    parent[find(weld[index[i + 1]])] = a;
    parent[find(weld[index[i + 2]])] = a;
  }

  const pieces = {};
  const size = {};
  for (let i = 0; i < count; i++) (pieces[find(weld[i])] ||= []).push(i);
  for (let i = 0; i < index.length; i += 3) {
    const root = find(weld[index[i]]);
    size[root] = (size[root] || 0) + 1;
  }

  // biggest piece first. 9 means the old stripes, which we hide
  const group = k => k === 0 ? 0 : k === 1 ? 1 : k === 2 ? 2 : [6, 7, 8, 9].includes(k) ? 9
    : [4, 24].includes(k) ? 5 : [12, 13, 14, 15, 16, 17, 18, 21].includes(k) ? 6 : 3;

  const partOf = new Float32Array(count);
  Object.keys(pieces)
    .sort((a, b) => size[b] - size[a] || a - b)
    .forEach((root, k) => pieces[root].forEach(i => { partOf[i] = group(k); }));
  return partOf;
}