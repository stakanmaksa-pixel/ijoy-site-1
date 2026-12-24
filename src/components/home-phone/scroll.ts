import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { PhoneScene } from "./scene";

gsap.registerPlugin(ScrollTrigger);

export function followScroll(source: HTMLElement, host: HTMLElement, scene: PhoneScene) {
  const hero = source.closest<HTMLElement>("[data-hero]")!;
  const row = hero.parentElement?.querySelector<HTMLElement>("[data-tiles]");
  const target = row?.querySelector<HTMLElement>("[data-phone-target]");
  const state = { progress: 0 };
  const clamp = gsap.utils.clamp(0, 1);
  let dx = 0, dy = 0, scale = 1, mobile = false;
  function measure() {
    if (!target) return;
    // The source is independent of the transformed canvas, even when resizing mid-flight.
    const from = source.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    dx = to.x + to.width / 2 - from.x - from.width / 2;
    dy = to.y + to.height / 2 - from.y - from.height / 2;
    scale = to.height / from.height;
    mobile = window.innerWidth < 768;
  }
  function draw() {
    const p = state.progress;
    scene.setProgress(p);
    if (!target || !row) return;

    // On narrow screens the price and buy button sit directly in the path.
    // Fade through the gap there so neither control is ever obscured.
    const fade = mobile ? clamp((Math.abs(p - 0.5) - 0.18) * 7) : 1;
    const travel = mobile ? (p < 0.5 ? p * 0.1 : 1 - (1 - p) * 0.14) : p;
    const size = 1 - (1 - scale) * (mobile ? clamp(p * 1.65) : p * (1.35 - 0.35 * p));
    host.style.transform = "translate3d(" + dx * travel + "px," + dy * travel + "px,0) scale(" + size + ")";
    host.style.pointerEvents = p > 0.08 ? "none" : "auto";
    host.style.opacity = String(fade);
    target.style.opacity = String(1 - clamp((p - (mobile ? 0.61 : 0.48)) * 6));
    hero.style.setProperty("--controls", String(1 - clamp(p * 5)));
    hero.toggleAttribute("data-in-motion", p > 0.19);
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
  // The cookie dialog can close while the mobile viewer is already active.
  const layout = new ResizeObserver(() => tween.scrollTrigger?.refresh());
  layout.observe(hero);
  if (row) layout.observe(row);
  return () => {
    layout.disconnect();
    tween.scrollTrigger?.kill();
    tween.kill();
    for (const key of ["transform", "opacity", "pointer-events"]) host.style.removeProperty(key);
    hero.removeAttribute("data-in-motion");
    hero.style.removeProperty("--controls");
    target?.style.removeProperty("opacity");
  };
}
