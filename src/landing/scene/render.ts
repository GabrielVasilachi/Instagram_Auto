import {
  DirectionalLight,
  HemisphereLight,
  MathUtils,
  Mesh,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Texture,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
} from 'three';
import { makeCamera } from './camera';

const restingAngle = -0.435;
const printDuration = 1040;

export function mountCamera(
  canvas: HTMLCanvasElement,
  initial: HTMLImageElement,
  onReady: (ok: boolean) => void,
) {
  // Frames are rendered on demand. Retain the last one when a mobile browser
  // recomposites the layer without resizing the canvas.
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'low-power',
  });
  if (!context) return;
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const scene = new Scene();
  const view = new PerspectiveCamera(24.9, 1, 0.1, 45);
  view.position.z = 15.55;
  const { model, sheet, print, shutter, flashLight } = makeCamera();
  const key = new DirectionalLight(0xfff9f2, 2.13);
  key.position.set(-4, 6, 6);
  const edge = new DirectionalLight(0xdad9ff, 1.63);
  edge.position.set(3, 4, -5);
  scene.add(model, new HemisphereLight(0xf8faff, 0xbcb3ec, 1.74), key, edge);
  const textures = new Map<string, Texture>();
  function picture(image: HTMLImageElement) {
    let map = textures.get(image.src);
    if (!map) {
      map = new Texture(image);
      map.colorSpace = SRGBColorSpace;
      map.anisotropy = 4;
      map.needsUpdate = true;
      textures.set(image.src, map);
    }
    return map;
  }
  print.map = picture(initial);
  let nextPicture = print.map;
  let frame = 0,
    last = 0,
    shotAt = -Infinity;
  let visible = false,
    lost = false,
    ready = false;
  let yaw = restingAngle,
    pitch = 0.225,
    targetYaw = yaw,
    targetPitch = pitch;

  function wake() {
    if (!frame && visible && !lost && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function draw(time: number) {
    frame = 0;
    if (!visible || lost || document.hidden) return;
    const delta = MathUtils.clamp((time - last) / 1000, 0, 0.07);
    last = time;
    yaw = MathUtils.damp(yaw, targetYaw, 8, delta);
    pitch = MathUtils.damp(pitch, targetPitch, 8, delta);
    const t = MathUtils.clamp((time - shotAt) / printDuration, 0, 1);
    // Pull the old print inside the body, then advance the new sheet through the rollers.
    const progress =
      t < 0.27 ? 1 - MathUtils.smootherstep(t, 0, 0.27) : MathUtils.smootherstep(t, 0.27, 1);
    if (t >= 0.27) print.map = nextPicture;
    sheet.position.y = 0.18 + 2.05 * progress;
    shutter.position.z = -0.079 * Math.sin(Math.PI * Math.min(t * 3.6, 1));
    flashLight.opacity = 0.94 * Math.max(0, 1 - Math.abs(t - 0.245) * 13);
    const kick = Math.sin(Math.PI * Math.min(t * 2, 1));
    model.rotation.set(pitch + 0.032 * kick, yaw, -0.104 + 0.022 * kick, 'ZXY');
    model.position.set(0.025, -0.774 + 0.06 * kick, 0);
    renderer.render(scene, view);
    if (!ready) {
      ready = true;
      onReady(true);
    }
    if (t < 1 || Math.abs(yaw - targetYaw) + Math.abs(pitch - targetPitch) > 0.00035) wake();
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const ratio = Math.min(Math.max(1.35, window.devicePixelRatio), 2, 1350 / w);
    if (canvas.width === Math.floor(w * ratio) && canvas.height === Math.floor(h * ratio)) return;
    renderer.setDrawingBufferSize(w, h, ratio);
    view.aspect = w / h;
    view.updateProjectionMatrix();
    wake();
  }
  const bounds = new ResizeObserver(resize);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
  });
  const events = new AbortController();
  const options = { signal: events.signal };
  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault();
      ready = false;
      lost = true;
      onReady(false);
    },
    options,
  );
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      lost = false;
      wake();
    },
    options,
  );
  document.addEventListener('visibilitychange', wake, options);
  bounds.observe(canvas);
  observer.observe(canvas);
  resize();

  return {
    point(x: number, y: number) {
      targetYaw = restingAngle + x * 0.24;
      targetPitch = 0.225 + y * 0.11;
      wake();
    },
    shoot(image: HTMLImageElement) {
      nextPicture = picture(image);
      // Rapid taps select the latest shot without restarting midway through a print.
      if (performance.now() - shotAt >= printDuration) shotAt = performance.now();
      wake();
    },
    dispose() {
      events.abort();
      observer.disconnect();
      bounds.disconnect();
      cancelAnimationFrame(frame);
      const resources = new Set<Material | Texture | BufferGeometry>(textures.values());
      model.traverse((item) => {
        if (!(item instanceof Mesh)) return;
        if ('isInstancedMesh' in item) item.dispose();
        resources.add(item.geometry);
        resources.add(item.material);
        if (item.material.map) resources.add(item.material.map);
      });
      resources.forEach((resource) => resource.dispose());
      renderer.dispose();
    },
  };
}
