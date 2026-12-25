import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { PhoneScene } from "./scene";

gsap.registerPlugin(ScrollTrigger);

export function followScroll(source: HTMLElement, host: HTMLElement, scene: PhoneScene) {
  const hero = source.closest<HTMLElement>("[data-hero]")!;
  const row = hero.parentElement?.querySelector<HTMLElement>("[data-tiles]");
  const target = row?.querySelector<HTMLElement>("[data-phone-target]");
  const state = { progress: 0 };
  // The tile has its own lightweight turntable. Never hide it behind a
  // transformed WebGL canvas whose source has already left the viewport.
  const clamp = gsap.utils.clamp(0, 1);
  let dx = 0, dy = 0, scale = 1;
  function measure() {
    if (!target) return;
    // The source is independent of the transformed canvas, even when resizing mid-flight.
    const from = source.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    dx = to.x + to.width / 2 - from.x - from.width / 2;
    dy = to.y + to.height / 2 - from.y - from.height / 2;
    scale = to.height / from.height;
  }
  function draw() {
    const p = state.progress;
    if (!target || !row) return scene.setProgress(p);

    // Finish the desktop flight in the gap before the heading.
    const acrossTitle = dx < -hero.clientWidth * 0.33;
    const travel = acrossTitle ? p * .82 : p;
    const fade = clamp(((acrossTitle ? .72 : .87) - p) / .23);
    scene.setProgress(Math.min(p, acrossTitle ? .72 : .87));
    const size = 1 - (1 - scale) * p * (1.35 - .35 * p);
    const controls = 1 - clamp(p * 5);
    host.style.transform = "translate3d(" + dx * travel + "px," + dy * travel + "px,0) scale(" + size + ")";
    host.style.pointerEvents = controls > 0.5 ? "auto" : "none";
    host.style.opacity = String(fade);
    host.style.transition = "none";
    hero.style.setProperty("--controls", String(controls));
    hero.toggleAttribute("data-in-motion", controls < 0.05);
  }

  function reset() {
    for (const key of ["transform", "opacity", "pointer-events", "transition"]) host.style.removeProperty(key);
    hero.removeAttribute("data-in-motion");
    hero.style.removeProperty("--controls");
  }
  measure();
  const tween = gsap.to(state, {
    progress: 1, ease: "power1.inOut", onUpdate: draw,
    scrollTrigger: {
      trigger: hero, start: "top top+=88", end: () => "+=" + Math.round(hero.offsetHeight * 0.87),
      scrub: 0.25, invalidateOnRefresh: true,
      onRefresh: () => { measure(); draw(); },
    },
  });
  // Keep the flight aligned when fonts load or the grid resizes.
  const layout = new ResizeObserver(() => tween.scrollTrigger?.refresh());
  layout.observe(hero);
  if (row) layout.observe(row);
  return () => {
    layout.disconnect();
    tween.scrollTrigger?.kill();
    tween.kill();
    reset();
  };
}
