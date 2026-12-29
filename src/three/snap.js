// Takes a picture of what the 3D view shows right now, on a dark background
export function takePicture(renderer, scene, camera, width = 1200) {
  renderer.render(scene, camera);            // draw once more so the picture is not empty
  const source = renderer.domElement;
  const height = Math.round(width * source.height / source.width);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const glow = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, width * 0.6);
  glow.addColorStop(0, '#383024');
  glow.addColorStop(0.7, '#0a0908');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', 0.9);
}