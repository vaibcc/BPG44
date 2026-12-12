const root = document.querySelector('#polo-view');
const fallback = document.querySelector('#polo-fallback');
const status = document.querySelector('#polo-status');
const controls = document.querySelector('#polo-controls');
const range = document.querySelector('#polo-angle');
const output = document.querySelector('#polo-angle-value');
const nameInput = document.querySelector('#polo-name');
const ready = 'Utilisez le curseur pour faire pivoter le polo.';
const unavailable = 'Modèle 3D indisponible sur cet appareil. Aperçu du polo affiché.';

async function start() {
  const T = await import('./polo-engine.js');
  const { GLTFLoader } = T;
  const renderer = new T.WebGLRenderer({antialias: true, alpha: true, powerPreference: 'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.outputColorSpace = T.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Modèle 3D du polo BPG44');
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 20);
  const pivot = new T.Group();
  scene.add(pivot, new T.HemisphereLight(0xffffff, 0xb9c6c2, 1.9));
  const key = new T.DirectionalLight(0xffffff, 1.25);
  key.position.set(1, 2, 4);
  const fill = new T.DirectionalLight(0xffffff, 1.1);
  fill.position.set(-2, 1, -4);
  scene.add(key, fill);

  const url = new URL('./BPG44-polo-3D.glb', import.meta.url);
  const gltf = await new GLTFLoader().loadAsync(url.href);
  const shirt = gltf.scene;
  // Normalize the mesh to a centered, metre-scale stage without rewriting the source asset.
  const sourceBox = new T.Box3().setFromObject(shirt);
  shirt.position.sub(sourceBox.getCenter(new T.Vector3()));
  pivot.add(shirt);
  pivot.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(shirt);
  const size = box.getSize(new T.Vector3());

  // The text is painted only on a transparent local canvas. Follow the back
  // surface so the preview turns with the garment and does not float behind it.
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 768;
  labelCanvas.height = 144;
  const context = labelCanvas.getContext('2d');
  const labelTexture = new T.CanvasTexture(labelCanvas);
  labelTexture.colorSpace = T.SRGBColorSpace;
  const width = size.x * .50, height = width * .1875, yBase = size.y * .075;
  const geometry = new T.PlaneGeometry(width, height, 24, 8);
  const positions = geometry.attributes.position;
  const ray = new T.Raycaster();
  const rayDirection = new T.Vector3(0, 0, 1);
  for (let i = 0; i < positions.count; i++) {
    const x = -positions.getX(i), y = positions.getY(i) + yBase;
    ray.set(new T.Vector3(x, y, box.min.z - 1), rayDirection);
    const hit = ray.intersectObject(shirt, true)[0];
    positions.setXYZ(i, x, y, (hit?.point.z ?? box.min.z) - .004);
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  const label = new T.Mesh(geometry, new T.MeshBasicMaterial({
    map: labelTexture, transparent: true, depthWrite: false, polygonOffset: true,
    polygonOffsetFactor: -1, side: T.DoubleSide,
  }));
  label.visible = false;
  label.renderOrder = 1;
  pivot.add(label);

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = 2 * Math.PI;
  let actual = 0, desired = 0, raf = 0, lost = false;
  function projection() {
    const w = Math.max(1, root.clientWidth), h = Math.max(1, root.clientHeight);
    const aspect = w / h;
    const half = Math.max(size.y * .61, size.x * .64 / aspect);
    camera.left = -half * aspect;
    camera.right = half * aspect;
    camera.top = half;
    camera.bottom = -half;
    camera.position.set(0, .035, 5);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  function invalidate() {
    if (!raf && !lost && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function frame() {
    raf = 0;
    if (lost || document.hidden) return;
    actual += (desired - actual) * (motion.matches ? 1 : .15);
    if (Math.abs(desired - actual) < .001) actual = desired;
    pivot.rotation.y = actual;
    renderer.render(scene, camera);
    if (actual !== desired) invalidate();
  }
  function rotate(deg) {
    range.value = String(deg);
    output.value = output.textContent = deg + '°';
    const angle = deg * Math.PI / 180;
    desired = angle + Math.round((actual - angle) / tau) * tau;
    invalidate();
  }
  range.addEventListener('input', () => rotate(Number(range.value)));
  nameInput.addEventListener('input', () => {
    const value = nameInput.value.trim();
    context.clearRect(0, 0, 768, 144);
    context.font = '700 95px system-ui, sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.lineWidth = 6;
    context.strokeStyle = '#10191c';
    context.fillStyle = '#ffffff';
    if (value) {
      context.strokeText(value, 384, 74, 708);
      context.fillText(value, 384, 74, 708);
    }
    labelTexture.needsUpdate = true;
    label.visible = Boolean(value);
    rotate(180);
  });
  const resize = () => { projection(); invalidate(); };
  window.addEventListener('resize', resize, {passive: true});
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(root);
  document.addEventListener('visibilitychange', invalidate);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    lost = true;
    fallback.hidden = false;
    canvas.hidden = controls.hidden = true;
    status.textContent = unavailable;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    canvas.hidden = controls.hidden = false;
    fallback.hidden = true;
    status.textContent = ready;
    resize();
  });
  root.appendChild(canvas);
  projection();
  renderer.render(scene, camera);
  fallback.hidden = true;
  controls.hidden = false;
  status.textContent = ready;
}
start().catch(error => {
  console.warn('BPG44 polo 3D:', error);
  status.textContent = unavailable;
});
