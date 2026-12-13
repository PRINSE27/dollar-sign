import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createShoe } from '../three/shoe.js';

export default function ShoeViewer({ config }) {
  const latest = useRef(config);
  latest.current = config;   // the 3D loop always reads the newest choices
  const box = useRef(null);
  const [status, setStatus] = useState('Loading the shoe…');

  useEffect(() => {
    const holder = box.current;
    let shoe = null;
    let alive = true;
    const clock = new THREE.Clock();

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.8;
    holder.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(1.8, 1.4, 4.2);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 3;
    controls.maxDistance = 7;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.5;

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

    const resize = () => {
      const { clientWidth: width, clientHeight: height } = holder;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(holder);

    renderer.setAnimationLoop(() => {
      if (shoe) shoe.update(clock.getDelta(), latest.current);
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
}