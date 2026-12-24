import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export type PhoneScene = {
  setColor(color: string): void;
  setProgress(progress: number): void;
  turn(deltaRadians: number): void;
  reset(): void;
  dispose(): void;
};

// Proportions of the rear view in the local iPhone 18 Pro photography.
// The bevels, depth and key placement are estimates in illustration units.
const finishes = [
  { name: "glacier", rail: 0x99a6be, satin: 0xaabbd6 },
  { name: "black", rail: 0x26262b, satin: 0x29292c },
  { name: "burgundy", rail: 0x632431, satin: 0x562334 },
  { name: "silver", rail: 0xd1cdc9, satin: 0xdedbd8 },
];
const lenses = [[-119, 330], [-119, 226], [-19, 278]];

function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Cannot draw the phone materials");
  return context;
}

async function loadFinish(finish: (typeof finishes)[number]) {
  const image = new Image();
  image.src = `/catalog/product-photos/september-2026/iphone-18-pro-${finish.name}.jpg`;
  await image.decode();

  // Only the inset glass uses pixels from the photo. The second view on the
  // right, outer frame, buttons and camera assembly stay outside this crop.
  const glass = surface(346, 518);
  const [x, y, sx, sy] = finish.name === "glacier"
    ? [19, 18, 302 / 392, 630 / 816]
    : [19, 19, 1, 1];
  glass.drawImage(image, x + 23 * sx, y + 271 * sy, 346 * sx, 518 * sy, 0, 0, 346, 518);
  return {
    name: finish.name,
    rail: new T.Color(finish.rail),
    satin: new T.Color(finish.satin),
    panel: glass.canvas,
  };
}

type Finish = Awaited<ReturnType<typeof loadFinish>>;

function wallpaper() {
  const context = surface(480, 1024);
  const light = context.createLinearGradient(0, 0, 480, 1024);
  light.addColorStop(0, "#DDD4FC");
  light.addColorStop(0.6, "#51416D");
  light.addColorStop(1, "#241C40");
  context.fillStyle = light;
  context.fillRect(0, 0, 480, 1024);
  return context;
}

// Bake the contact shadows into the camera plate to avoid a live shadow pass.
function plateShading() {
  const context = surface(345, 209);
  const fill = context.createLinearGradient(0, 0, 345, 160);
  fill.addColorStop(0, "#ffffff");
  fill.addColorStop(1, "#bdbdbd");
  context.fillStyle = fill;
  context.fillRect(0, 0, 345, 209);
  for (const [x, y] of lenses) {
    const left = 172.5 + x + 4;
    const top = 104.5 - (y - 278) + 6;
    const shade = context.createRadialGradient(left, top, 36, left, top, 63);
    shade.addColorStop(0, "rgba(0,0,0,.8)");
    shade.addColorStop(0.46, "rgba(0,0,0,.35)");
    shade.addColorStop(1, "rgba(0,0,0,0)");
    context.fillStyle = shade;
    context.fillRect(left - 63, top - 63, 126, 126);
  }
  return context;
}

function stripReflection() {
  const context = surface(256, 128);
  const strip = context.createLinearGradient(0, 0, 256, 60);
  for (const [stop, value] of [
    [0, 0], [0.34, 0], [0.48, 255], [0.53, 185], [0.55, 60], [0.57, 155], [0.67, 0], [1, 0],
  ]) {
    strip.addColorStop(stop, `rgb(${value},${value},${value})`);
  }
  context.fillStyle = strip;
  context.fillRect(0, 0, 256, 128);
  return context;
}

// Subtle concentric reflections on the inner bevel, beneath the lens glass.
function lensShading() {
  const context = surface(128, 128);
  const shade = context.createRadialGradient(64, 64, 12, 64, 64, 64);
  shade.addColorStop(0, "#0b0c12");
  shade.addColorStop(0.52, "#232429");
  shade.addColorStop(0.66, "#1c1c20");
  shade.addColorStop(0.87, "#151519");
  shade.addColorStop(1, "#232324");
  context.fillStyle = shade;
  context.fillRect(0, 0, 128, 128);
  return context;
}

// Generate rings around a rounded rectangle. Two quarter-circle bevels meet
// a vertical sidewall. Keeping the UVs planar also fits the inset glass.
function slabGeometry(width: number, height: number, radius: number, depth: number, bevel: number) {
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const indices: number[] = [];
  const segments = 16;
  const count = 4 * (segments + 1);
  const steps = 5;
  const rows = 2 * (steps + 1);
  for (let row = 0; row < rows; row++) {
    const front = row > steps;
    const angle = (row - steps - Number(front)) * Math.PI / (2 * steps);
    const r = radius - bevel + bevel * Math.cos(angle);
    const z = (front ? 1 : -1) * (depth / 2 - bevel) + bevel * Math.sin(angle);
    for (let corner = 0; corner < 4; corner++) {
      const ox = (corner === 0 || corner === 3 ? 1 : -1) * (width / 2 - radius);
      const oy = (corner < 2 ? 1 : -1) * (height / 2 - radius);
      for (let i = 0; i <= segments; i++) {
        const phi = (corner + i / segments) * Math.PI / 2;
        const cos = Math.cos(phi);
        const sin = Math.sin(phi);
        const x = ox + cos * r;
        const y = oy + sin * r;
        position.push(x, y, z);
        normal.push(cos * Math.cos(angle), sin * Math.cos(angle), Math.sin(angle));
        uv.push(x / width + 0.5, y / height + 0.5);
        if (row === 0) continue;
        const offset = (row - 1) * count;
        const index = corner * (segments + 1) + i;
        const a = offset + index;
        const b = offset + (index + 1) % count;
        indices.push(a, b, b + count, a, b + count, a + count);
      }
    }
  }
  const end = (rows - 1) * count;
  for (let i = 1; i < count - 1; i++) {
    indices.push(0, i + 1, i, end, end + i, end + i + 1);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new T.Float32BufferAttribute(normal, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  return geometry;
}

function makePhone(initial: Finish) {
  const phone = new T.Group();
  phone.name = "iJoy · iPhone 18 Pro";
  const textures: T.Texture[] = [];
  function texture(context: CanvasRenderingContext2D) {
    const map = new T.CanvasTexture(context.canvas);
    map.colorSpace = T.SRGBColorSpace;
    textures.push(map);
    return map;
  }
  const glass = surface(346, 518);
  const snapshot = surface(346, 518);
  glass.drawImage(initial.panel, 0, 0);
  const panelMap = texture(glass);
  const material = (color: T.ColorRepresentation, metalness: number, roughness: number) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const rail = material(initial.rail, 0.62, 0.27);
  const satin = material(initial.satin, 0.34, 0.38);
  const plate = material(initial.satin, 0.37, 0.32);
  plate.map = texture(plateShading());
  const reflection = texture(stripReflection());
  plate.emissiveMap = reflection;
  plate.emissive.set(0xffffff);
  const back = material(0xffffff, 0.07, 0.55);
  back.map = panelMap;
  const polished = material(0xe5eef8, 0.81, 0.21);
  const graphite = material(0x28282d, 0.44, 0.28);
  const lensBezel = material(0xffffff, 0.19, 0.34);
  lensBezel.map = texture(lensShading());
  const black = material(0x101014, 0.12, 0.25);
  const camera = material(0x151923, 0.46, 0.165);
  const iris = material(0x1d2645, 0.34, 0.15);
  const lens = new T.MeshStandardMaterial({
    color: 0x182444, metalness: 0.5, roughness: 0.1, transparent: true, opacity: 0.35,
  });
  const glint = material(0x9ca6fb, 0.35, 0.17);
  glint.emissive.set(0x263866);

  function draw(name: string, geo: T.BufferGeometry, mat: T.Material, x: number, y: number, z: number) {
    const mesh = new T.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    phone.add(mesh);
    return mesh;
  }
  const cylinder = new T.CylinderGeometry(1, 1, 1, 64);
  function disc(name: string, radius: number, depth: number, mat: T.Material, x: number, y: number, z: number) {
    const mesh = draw(name, cylinder, mat, x, y, z);
    mesh.rotation.x = Math.PI / 2;
    mesh.scale.set(radius, depth, radius);
    return mesh;
  }

  draw("Satin frame", slabGeometry(392, 816, 80, 42, 10), rail, 0, 0, 0);
  draw("Rear housing", slabGeometry(388, 812, 78, 11, 5), satin, 0, 0, 17);
  draw("Rear glass", slabGeometry(346, 518, 45, 2, 0.8), back, 0, -122, 22.2);
  draw("Camera housing", slabGeometry(356, 220, 58, 18, 8.5), rail, 0, 278, 28);
  draw("Camera plate", slabGeometry(345, 209, 53, 4, 1.8), plate, 0, 278, 36);
  const outer = new T.TorusGeometry(44, 1.55, 10, 64);
  const bevel = new T.TorusGeometry(42, 1.35, 10, 64);
  const ring = new T.TorusGeometry(39.3, 0.8, 8, 64);
  const inner = new T.TorusGeometry(19, 0.58, 8, 48);
  const dome = new T.SphereGeometry(15, 28, 12);
  for (const [x, y] of lenses) {
    disc("Barrel", 45, 13, rail, x, y, 44);
    draw("Machined ring", outer, polished, x, y, 50);
    draw("Barrel edge", bevel, rail, x, y, 50.7);
    disc("Lens bezel", 40.8, 2.4, lensBezel, x, y, 51.25);
    draw("Outer ring", ring, graphite, x, y, 52.4);
    draw("Inner ring", inner, graphite, x, y, 52.65);
    disc("Lens", 17.5, 1.25, camera, x, y, 52.1);
    disc("Optic", 10.7, 0.7, iris, x, y, 52.7);
    disc("Aperture", 7, 0.6, black, x, y, 53.05);
    draw("Lens glass", dome, lens, x, y, 53.15).scale.z = 0.12;
    disc("Glint", 2.45, 0.34, glint, x - 4, y + 6, 54.95).scale.x *= 0.62;
  }
  disc("Flash rim", 17.9, 1.2, polished, 120, 332, 38.2);
  const flash = material(0xfff3d9, 0.1, 0.38);
  flash.emissive.set(0x544e42);
  disc("Flash", 16.4, 0.85, flash, 120, 332, 38.7);
  disc("Rear sensor", 18.7, 1.5, black, 120, 223, 38.08);
  disc("Microphone", 2.1, 1, graphite, 120, 278, 38.2);

  for (const [side, y, length] of [[-1, 111, 92], [1, 185, 36], [1, 109, 67], [1, 24, 67]]) {
    draw("Side key", slabGeometry(14, length, 7, 5, 2), rail, side * 197, y, 0).rotation.y = Math.PI / 2;
  }
  const display = new T.MeshBasicMaterial({ map: texture(wallpaper()), toneMapped: false });
  draw("Bezel", slabGeometry(388, 812, 79, 6, 2.8), black, 0, 0, -22.2);
  draw("Display", slabGeometry(366, 790, 68, 1.6, 0.68), display, 0, 0, -25.5).rotation.y = Math.PI;
  draw("Front island", slabGeometry(86, 32, 16, 2, 0.8), black, 0, 365, -26.3);
  disc("Front camera", 7, 1, camera, -25, 365, -27.1);

  const startRail = rail.color.clone();
  const startSatin = satin.color.clone();
  let finish = initial;
  let changedAt: number | null = null;
  function paint(next: Finish) {
    if (finish === next) return;
    // An interrupted transition starts from the actual visible frame.
    snapshot.drawImage(glass.canvas, 0, 0);
    startRail.copy(rail.color);
    startSatin.copy(satin.color);
    finish = next;
    changedAt = performance.now();
  }
  function update(time: number, progress: number) {
    // Slide a narrow softbox reflection across the machined surface. The
    // barrels occlude it naturally and the dark lenses keep their contrast.
    reflection.offset.x = 0.92 - 1.84 * progress;
    if (changedAt !== null) {
      const t = T.MathUtils.smoothstep(time - changedAt, 0, 200);
      rail.color.lerpColors(startRail, finish.rail, t);
      satin.color.lerpColors(startSatin, finish.satin, t);
      plate.color.copy(satin.color);
      glass.drawImage(snapshot.canvas, 0, 0);
      glass.globalAlpha = t;
      glass.drawImage(finish.panel, 0, 0);
      glass.globalAlpha = 1;
      panelMap.needsUpdate = true;
      if (t >= 1) changedAt = null;
    }
    plate.emissiveIntensity = 0.08 + 0.3 * plate.color.g;
    return changedAt !== null;
  }
  function dispose() {
    const resources = new Set<{ dispose(): void }>(textures);
    for (const child of phone.children) {
      if (child instanceof T.Mesh) {
        resources.add(child.geometry);
        resources.add(child.material);
      }
    }
    resources.forEach(resource => resource.dispose());
  }
  return { phone, paint, update, dispose };
}

function lightStudio(scene: T.Scene, renderer: T.WebGLRenderer) {
  const room = new RoomEnvironment();
  const generator = new T.PMREMGenerator(renderer);
  let environment: T.WebGLRenderTarget;
  try {
    environment = generator.fromScene(room, 0.05, 0.1, 100, { size: 128 });
  } finally {
    room.dispose();
    generator.dispose();
  }
  scene.environment = environment.texture;
  scene.environmentRotation.x = -0.5;
  scene.environmentIntensity = 0.68;
  const light = (x: number, y: number, z: number, intensity: number) => {
    const source = new T.DirectionalLight(0xffffff, intensity);
    source.position.set(x, y, z);
    scene.add(source);
  };
  light(-3, 6, 5, 1.45);
  light(4, 3, -4, 2.65);
  light(2, -4, 2, 0.42);
  scene.add(new T.HemisphereLight(0xffffff, 0xaaaaaa, 0.45));
  return environment;
}

export async function createScene(
  host: HTMLElement,
  color: string,
  onError: () => void,
): Promise<PhoneScene> {
  const paints = await Promise.all(finishes.map(loadFinish));
  const findFinish = (name: string) => paints.find(finish => finish.name === name.toLowerCase());
  const initial = findFinish(color);
  if (!initial) throw new Error("Missing iPhone 18 Pro finish");

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
  if (!context) throw new Error("WebGL 2 unavailable");
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(26, 1, 800, 3600);
  const model = makePhone(initial);
  scene.add(model.phone);
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setClearColor(0, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.91;
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    display: "block", width: "100%", height: "100%", touchAction: "pan-y pinch-zoom", cursor: "grab",
  });

  let environment: T.WebGLRenderTarget | undefined;
  let disposed = false;
  const bounds = host.getBoundingClientRect();
  let visible = bounds.top < window.innerHeight && bounds.bottom > 0
    && bounds.left < window.innerWidth && bounds.right > 0;
  let frame = 0;
  let progress = 0;
  let manual = 0;
  let from = 0;
  let target = 0;
  let turnStart = 0;
  let drag: { id: number; x: number; yaw: number; width: number } | null = null;
  const events = new AbortController();
  const resizeObserver = new ResizeObserver(resize);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio > 0;
    schedule();
  }, { threshold: [0, 0.001] });

  function schedule() {
    if (!frame && visible && !document.hidden && !disposed) frame = requestAnimationFrame(render);
  }

  function render(time: number) {
    frame = 0;
    if (disposed || !visible || document.hidden) return;
    const painting = model.update(time, progress);
    if (manual !== target) {
      const t = T.MathUtils.smoothstep(time - turnStart, 0, 320);
      manual = t === 1 ? target : T.MathUtils.lerp(from, target, t);
    }

    // The user's rotation is relative to the scroll pose. Only reset() removes
    // it, even when the scroll animation reverses or the finish changes.
    const yaw = 0.415 - 1.2 * progress;
    const roll = -Math.PI / 15 * (1 - progress);
    model.phone.rotation.set(-0.08, yaw + manual, roll, "ZXY");
    camera.position.z = 2040 - 27 * Math.sin(Math.PI * progress);
    renderer.render(scene, camera);
    if (painting || manual !== target) schedule();
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height || disposed) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const ratio = Math.min(Math.max(window.devicePixelRatio || 1, 1.4), 1.8, 1280 / height);
    renderer.setDrawingBufferSize(width, height, ratio);
    schedule();
  }

  function startDrag(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    const { width } = canvas.getBoundingClientRect();
    if (!width) return;
    canvas.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, yaw: manual, width };
    target = manual;
    canvas.style.cursor = "grabbing";
  }
  function moveDrag(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return;
    manual = drag.yaw + (event.clientX - drag.x) / drag.width * 2 * Math.PI;
    target = manual;
    schedule();
  }
  function endDrag(event: PointerEvent) {
    if (event.pointerId === drag?.id) {
      drag = null;
      canvas.style.cursor = "grab";
    }
  }
  function turn(deltaRadians: number) {
    from = manual;
    target += deltaRadians;
    turnStart = performance.now();
    schedule();
  }
  function reset() {
    manual = Math.atan2(Math.sin(manual), Math.cos(manual));
    target = 0;
    turn(0);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    events.abort();
    resizeObserver.disconnect();
    intersection.disconnect();
    canvas.remove();
    model.dispose();
    environment?.dispose();
    renderer.dispose();
  }
  function fail() {
    if (disposed) return;
    dispose();
    onError();
  }
  try {
    environment = lightStudio(scene, renderer);
    const { signal } = events;
    canvas.addEventListener("webglcontextlost", fail, { signal });
    canvas.addEventListener("pointerdown", startDrag, { signal });
    canvas.addEventListener("pointermove", moveDrag, { signal });
    canvas.addEventListener("pointerup", endDrag, { signal });
    canvas.addEventListener("pointercancel", endDrag, { signal });
    canvas.addEventListener("lostpointercapture", endDrag, { signal });
    document.addEventListener("visibilitychange", schedule, { signal });
    host.append(canvas);
    resizeObserver.observe(host);
    intersection.observe(host);
    resize();
    // Resolve only after the first visible frame so the still can fade out.
    cancelAnimationFrame(frame);
    render(performance.now());
  } catch (error) {
    dispose();
    throw error;
  }
  return {
    setColor(name) {
      const next = findFinish(name);
      if (!next) return fail();
      model.paint(next);
      schedule();
    },
    setProgress(value) {
      const next = T.MathUtils.clamp(value, 0, 1);
      if (progress === next) return;
      progress = next;
      schedule();
    },
    turn,
    reset,
    dispose,
  };
}
