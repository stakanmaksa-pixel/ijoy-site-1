export type PhoneScene = {
  setColor(color: string): void;
  setProgress(progress: number): void;
  setPreview(angle: number): void;
  turn(deltaRadians: number): void;
  spin(): void;
  reset(): void;
  dispose(): void;
};

export type PhoneRenderer = {
  canvas: HTMLCanvasElement;
  draw(time: number, progress: number, angle: number): boolean;
  resize(width: number, height: number): void;
  setColor(name: string): void | Promise<void>;
  dispose(): void;
};

async function loadRenderer(color: string): Promise<PhoneRenderer> {
  if (window.WebGL2RenderingContext) {
    try {
      const { webGLRenderer } = await import("./webgl");
      return await webGLRenderer(color);
    } catch {
      // A WebView may expose the WebGL API but refuse a graphics context.
    }
  }
  const { frameRenderer } = await import("./frames");
  return frameRenderer(color);
}

export async function createScene(
  host: HTMLElement,
  color: string,
  onError: () => void,
  onFullTurn?: () => void,
): Promise<PhoneScene> {
  const renderer = await loadRenderer(color);
  const { canvas } = renderer;
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    display: "block", width: "100%", height: "100%", touchAction: "pan-y pinch-zoom", cursor: "grab",
  });

  let disposed = false;
  const bounds = host.getBoundingClientRect();
  let visible = bounds.top < window.innerHeight && bounds.bottom > 0
    && bounds.left < window.innerWidth && bounds.right > 0;
  let frame = 0;
  let progress = 0;
  let preview = 0;
  let manual = 0;
  let from = 0;
  let target = 0;
  let turnStart = 0;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const circle = 2 * Math.PI;
  let turnDuration = 320;
  let lastTurn = 0;
  let spinning = false;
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
    if (manual !== target) {
      const u = reduced.matches ? 1 : Math.max(0, Math.min(1, (time - turnStart) / turnDuration));
      const t = u * u * (3 - 2 * u);
      manual = t === 1 ? target : from + (target - from) * t;
    }
    // Category previews must not change the angle chosen in the banner, or
    // count towards the full-turn easter egg.
    const painting = renderer.draw(reduced.matches ? time + 250 : time, progress, manual + preview);
    // Measure net rotation in either direction, excluding the scroll pose.
    const distance = manual - lastTurn;
    if (Math.abs(distance) >= circle - 1e-6) {
      lastTurn += Math.sign(distance) * circle * Math.floor((Math.abs(distance) + 1e-6) / circle);
      if (!reduced.matches) onFullTurn?.();
    }
    if (manual === target) spinning = false;
    if (painting || manual !== target) schedule();
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height || disposed) return;
    renderer.resize(width, height);
    schedule();
  }

  function startDrag(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    const { width } = canvas.getBoundingClientRect();
    if (!width) return;
    canvas.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, yaw: manual, width };
    spinning = false;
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
    if (spinning) target = manual;
    spinning = false;
    turnDuration = 320;
    from = manual;
    target += deltaRadians;
    turnStart = performance.now();
    schedule();
  }
  function spin() {
    if (reduced.matches) return turn(Math.PI / 2);
    if (spinning || drag) return;
    spinning = true;
    from = lastTurn = manual;
    target = from + circle;
    turnStart = performance.now();
    turnDuration = 2200;
    schedule();
  }
  function reset() {
    spinning = false;
    lastTurn = 0;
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
    renderer.dispose();
  }
  function fail() {
    if (disposed) return;
    dispose();
    onError();
  }
  try {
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
      try {
        const ready = renderer.setColor(name);
        if (ready) ready.then(schedule, fail);
        else schedule();
      } catch {
        fail();
      }
    },
    setPreview(angle) {
      if (preview === angle) return;
      preview = angle;
      schedule();
    },
    setProgress(value) {
      const next = Math.max(0, Math.min(1, value));
      if (progress === next) return;
      progress = next;
      schedule();
    },
    turn,
    spin,
    reset,
    dispose,
  };
}
