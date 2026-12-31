import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createShoe } from './shoe.js';
import { createWatch } from './watch.js';
import { createSunglasses } from './sunglasses.js';
import { createFootwear } from './footwear.js';
import { COLOURWAYS as FOOT_COLOURS, START_FINISH as FOOT_FINISH } from '../data/footwear.js';

import { takePicture } from './snap.js';
import { COLOURWAYS, START_FINISH } from '../data/sneakers.js';

// How each collection is photographed for the home page
const SHOOTS = {
  sneakers: {
    camera: [1.9, 1.2, 4.4],
    config: { height: 'High', colours: COLOURWAYS['Noir Or'], finishes: START_FINISH },
    make: () => new Promise((resolve, reject) => {
      new GLTFLoader().load('/shoe/MaterialsVariantsShoe.gltf', gltf => resolve(createShoe(gltf.scene)), undefined, reject);
    }),
  },
    sandals: {
    camera: [1.6, 1.3, 4.6],
    config: { model: 'Floater', colours: FOOT_COLOURS['Noir Or'], finishes: FOOT_FINISH },
    still:true,
    make: async () => createFootwear(),
  },
  watches: {
    camera: [1.1, 0.5, 5.4],
    config: { model: 'Chronograph', caseName: 'Rose gold', dial: '#0d0d0d', strap: 'Cognac leather' },
    make: async () => createWatch(),
  },
  sunglasses: {
    camera: [1.3, 0.6, 5.2],
    config: { model: 'Aviator', frame: 'Yellow gold', lens: 'Smoke', style: 'Gradient' },
    make: async () => createSunglasses(),
  },
};

const pictures = {};

// Returns a picture of one collection. Each one is drawn only once.
export function showcase(kind) {
  pictures[kind] ||= draw(SHOOTS[kind]);
  return pictures[kind];
}

async function draw(shoot) {
  await document.fonts.load('italic 500 104px "Bodoni Moda"');

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(1);
  renderer.setSize(960, 720, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.8;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(30, 960 / 720, 0.1, 100);
  camera.position.set(...shoot.camera);
  camera.lookAt(0, 0, 0);

  const product = await shoot.make();
  scene.add(product.mesh);
  product.update(0.016, shoot.config);
  product.update(0.016, shoot.config);

  const picture = takePicture(renderer, scene, camera, 960);
  pmrem.dispose();
  renderer.dispose();
  return picture;
}