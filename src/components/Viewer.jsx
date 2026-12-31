import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { takePicture } from '../three/snap.js';

// A reusable 3D stage. "create" builds the product, "config" holds the choices.
// Optional: "views" is a list of camera angles ({ Top: [around, up-down], ... }) and "view" is the one chosen, like { name: 'Top' }.
const Viewer = forwardRef(function Viewer({ create, config, views, view }, ref) {
  const box = useRef(null);
  const latest = useRef({ config, view, views });
  latest.current = { config, view, views };   // the 3D loop always reads the newest choices
  const picture = useRef(null);
  useImperativeHandle(ref, () => ({ snap: width => picture.current?.(width) }));

  useEffect(() => {
    const holder = box.current;
    let product = null;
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
    controls.addEventListener('start', () => { goal = null; });   // dragging wins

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

    const position = new THREE.Spherical();
    picture.current = width => takePicture(renderer, scene, camera, width);

    renderer.setAnimationLoop(() => {
      const delta = clock.getDelta();
      const { config: choices, view: wanted, views: angles } = latest.current;

      if (angles && wanted && wanted !== seenView) {   // a view button was pressed
        seenView = wanted;
        goal = angles[wanted.name];
        controls.autoRotate = wanted.name === 'Spin';
      }
      if (goal) {                                      // glide the camera there
        const step = 1 - Math.exp(-delta * 5);
        position.setFromVector3(camera.position);
        const turn = Math.atan2(Math.sin(goal[0] - position.theta), Math.cos(goal[0] - position.theta));
        const tilt = goal[1] - position.phi;
        position.theta += turn * step;
        position.phi += tilt * step;
        camera.position.setFromSpherical(position);
        if (Math.abs(turn) < 0.005 && Math.abs(tilt) < 0.005) goal = null;
      }

      if (product) product.update(delta, choices);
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