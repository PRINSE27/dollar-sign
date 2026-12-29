import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createShoe } from '../three/shoe.js';
import { takePicture } from '../three/snap.js';

// camera angle for each view: [around, up-down]
const VIEWS = {
  Spin: [0.4, 1.3],
  Side: [0, Math.PI / 2],
  Front: [Math.PI / 2, 1.45],
  Heel: [-Math.PI / 2, 1.4],
  Top: [0, 0.001],
  Sole: [0, Math.PI - 0.001],
};
export const VIEW_NAMES = Object.keys(VIEWS);

const ShoeViewer = forwardRef(function ShoeViewer({ config, view }, ref) {
  const latest = useRef({ config, view });
  latest.current = { config, view };   // the 3D loop always reads the newest choices
  const box = useRef(null);
  const picture = useRef(null);
  useImperativeHandle(ref, () => ({ snap: width => picture.current?.(width) }));
  const [status, setStatus] = useState('Loading the shoe…');

  useEffect(() => {
    const holder = box.current;
    let shoe = null;
    let alive = true;
    let seenView = null;
    let goal = null;
    const clock = new THREE.Clock();

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.8;
    holder.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(1.8, 1.4, 4.4);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 3;
    controls.maxDistance = 8;
    controls.autoRotateSpeed = 1.5;
    controls.addEventListener('start', () => { goal = null; });   // dragging wins

    new GLTFLoader().load(
      '/shoe/MaterialsVariantsShoe.gltf',
      async (gltf) => {
        await document.fonts.load('italic 500 104px "Bodoni Moda"');
        if (!alive) return;
        shoe = createShoe(gltf.scene);
        scene.add(shoe.mesh);
        setStatus('');
      },
      undefined,
      () => setStatus('Could not load the shoe. Check the public/shoe folder.'),
    );

    const observer = new ResizeObserver(() => {
      const { clientWidth: width, clientHeight: height } = holder;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.zoom = Math.min(1, camera.aspect * 0.8);   // fit narrow phone screens
      camera.updateProjectionMatrix();
    });
    observer.observe(holder);

    const position = new THREE.Spherical();
    picture.current = width => takePicture(renderer, scene, camera, width);

    renderer.setAnimationLoop(() => {
      const delta = clock.getDelta();
      const { config: choices, view: wanted } = latest.current;

      if (wanted !== seenView) {          // a view button was pressed
        seenView = wanted;
        goal = VIEWS[wanted.name];
        controls.autoRotate = wanted.name === 'Spin';
      }
      if (goal) {                         // glide the camera there
        const step = 1 - Math.exp(-delta * 5);
        position.setFromVector3(camera.position);
        const turn = Math.atan2(Math.sin(goal[0] - position.theta), Math.cos(goal[0] - position.theta));
        const tilt = goal[1] - position.phi;
        position.theta += turn * step;
        position.phi += tilt * step;
        camera.position.setFromSpherical(position);
        if (Math.abs(turn) < 0.005 && Math.abs(tilt) < 0.005) goal = null;
      }

      if (shoe) shoe.update(delta, choices);
      controls.update();
      renderer.render(scene, camera);
    });

    return () => {
      alive = false;
      renderer.setAnimationLoop(null);
      observer.disconnect();
      controls.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div className="viewer" ref={box}>
      {status ? <p className="status">{status}</p> : null}
    </div>
  );
});

export default ShoeViewer;