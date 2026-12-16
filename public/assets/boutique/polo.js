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

  // Optional correction: use the mesh's own Matrix4 (the bundle does not export Matrix4).
  // Prepare all geometry changes before applying them; never block the original viewer.
  try {
    const waistCenter = box.getCenter(new T.Vector3());
    const vertex = new T.Vector3();
    const pending = [];
    const smooth = (a, b, x) => {
      const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    shirt.traverse(node => {
      if (!node.isMesh || node.isSkinnedMesh || !node.geometry?.attributes.position) return;
      const geometry = node.geometry.clone();
      const positions = geometry.attributes.position;
      const inverse = node.matrixWorld.clone().invert();
      for (let i = 0; i < positions.count; i++) {
        vertex.fromBufferAttribute(positions, i).applyMatrix4(node.matrixWorld);
        const y = (vertex.y - box.min.y) / Math.max(size.y, 1e-6);
        const x = Math.abs(vertex.x - waistCenter.x) / Math.max(size.x * .5, 1e-6);
        const front = Math.max(0, vertex.z - waistCenter.z);
        const waist = smooth(.08, .27, y) * (1 - smooth(.38, .58, y));
        const central = 1 - smooth(.35, .85, x);
        vertex.z -= front * .18 * waist * central;
        vertex.applyMatrix4(inverse);
        positions.setXYZ(i, vertex.x, vertex.y, vertex.z);
      }
      positions.needsUpdate = true;
      geometry.computeVertexNormals();
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      pending.push([node, geometry]);
    });
    for (const [node, geometry] of pending) node.geometry = geometry;
  } catch (error) {
    console.warn('BPG44 polo: correction de la silhouette ignorée', error);
  }

  // The back photo occupies the top-right quadrant of this GLB's texture atlas.
  // Paint onto a private texture copy so the name follows the fabric at all angles.
  let cloth;
  shirt.traverse(node => { if (!cloth && node.isMesh && node.material?.map) cloth = node.material; });
  const originalMap = cloth.map;
  const atlas = originalMap.image;
  const nameCanvas = document.createElement('canvas');
  nameCanvas.width = atlas.width;
  nameCanvas.height = atlas.height;
  const context = nameCanvas.getContext('2d');
  const personalizedMap = new T.CanvasTexture(nameCanvas);
  personalizedMap.colorSpace = originalMap.colorSpace;
  personalizedMap.flipY = originalMap.flipY;
  personalizedMap.wrapS = originalMap.wrapS;
  personalizedMap.wrapT = originalMap.wrapT;
  personalizedMap.magFilter = originalMap.magFilter;
  personalizedMap.minFilter = originalMap.minFilter;
  personalizedMap.anisotropy = originalMap.anisotropy;
  const scale = nameCanvas.width / 1600;
  let nameFont = 'sans-serif';
  let fontRequest;
  function loadNameFont() {
    if (!fontRequest && 'FontFace' in window && document.fonts) {
      const fontUrl = new URL('./Montserrat-Variable.ttf', import.meta.url);
      fontRequest = Promise.resolve().then(() => new FontFace('BPG Montserrat', `url("${fontUrl.href}")`, {weight: '100 900', style: 'normal'}).load()).then(font => {
        document.fonts.add(font);
        nameFont = '"BPG Montserrat", sans-serif';
        showName(nameInput.value.trim());
        invalidate();
      }).catch(() => { /* Keep the local sans-serif fallback if the font cannot load. */ });
    }
  }
  function showName(value) {
    if (!value) {
      cloth.map = originalMap;
      return;
    }
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.drawImage(atlas, 0, 0);
    // Erase only the small ST mark using nearby plain black fabric.
    context.drawImage(atlas, 1174 * scale, 146 * scale, 52 * scale, 28 * scale,
      1174 * scale, 117 * scale, 52 * scale, 28 * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    // Match the reference polo: light geometric capitals with generous tracking.
    const lettering = value.normalize('NFC').toLocaleUpperCase('fr-FR');
    const glyphs = Array.from(lettering);
    context.font = `300 32px ${nameFont}`;
    context.textAlign = 'left';
    context.textBaseline = 'middle';
    context.fillStyle = '#f2f2f2';
    const tracking = 3.2;
    const widths = glyphs.map(glyph => context.measureText(glyph).width);
    const width = widths.reduce((total, w) => total + w, 0) + tracking * Math.max(0, glyphs.length - 1);
    const fit = Math.min(1, 224 / Math.max(1, width));
    context.save();
    context.translate(1198, 131);
    context.scale(fit, 1);
    let x = -width / 2;
    glyphs.forEach((glyph, index) => {
      context.fillText(glyph, x, 0);
      x += widths[index] + tracking;
    });
    context.restore();
    personalizedMap.needsUpdate = true;
    cloth.map = personalizedMap;
  }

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
    showName(nameInput.value.trim());
    if (nameInput.value.trim()) loadNameFont();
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
