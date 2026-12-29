import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { takePicture } from '../three/snap.js';

// A reusable 3D stage. "create" builds the product, "config" holds the choices.
const Viewer = forwardRef(function Viewer({ create, config }, ref) {
  const box = useRef(null);
  const latest = useRef(config);
  latest.current = config;
  const picture = useRef(null);
  useImperativeHandle(ref, () => ({ snap: width => picture.current?.(width) }));

  useEffect(() => {
    const holder = box.current;
    let product = null;
    let alive = true;
    const clock = new THREE.Clock();

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.8;
    holder.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(1.6, 0.9, 5.2);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 3;
    controls.maxDistance = 8;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1;

    // wait for the fonts, because the product paints text on itself
    document.fonts.load('italic 500 82px "Bodoni Moda"').then(() => {
      if (!alive) return;
      product = create();
      scene.add(product.mesh);
    });

    const observer = new ResizeObserver(() => {
      renderer.setSize(holder.clientWidth, holder.clientHeight);
      camera.aspect = holder.clientWidth / holder.clientHeight;
      camera.updateProjectionMatrix();
    });
    observer.observe(holder);

    picture.current = width => takePicture(renderer, scene, camera, width);

    renderer.setAnimationLoop(() => {
      if (product) product.update(clock.getDelta(), latest.current);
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
  }, [create]);

  return <div className="viewer" ref={box} />;
});

export default Viewer;