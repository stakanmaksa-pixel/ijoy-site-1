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

    // On mobile the price and buy button sit directly in the path. Keep the
    // phone in its hero until it leaves the viewport, then crossfade in place.
    // The first tile sits on the far left under the section heading. End the
    // long diagonal in the open space and blend into the tile, so pausing or
    // scrolling back never leaves a phone on top of text or another category.
    const acrossTitle = !mobile && dx < -hero.clientWidth * 0.33;
    const arrival = mobile ? clamp((p - 0.88) / 0.12) : clamp((p - 0.75) / 0.14);
    const travel = mobile ? Number(p > 0.88) : acrossTitle ? (p >= 0.75 ? 1 : p * 0.82) : p;
    const fade = mobile ? (travel ? arrival : clamp((0.88 - p) / 0.13))
      : acrossTitle ? (p >= 0.75 ? arrival : clamp((0.72 - p) / 0.21)) : 1;
    const size = 1 - (1 - scale) * (mobile ? travel : p * (1.35 - 0.35 * p));
    const controls = mobile ? clamp((0.76 - p) * 6) : 1 - clamp(p * 5);
    const displayScale = acrossTitle && p >= 0.75 ? scale : size;
    host.style.transform = "translate3d(" + dx * travel + "px," + dy * travel + "px,0) scale(" + displayScale + ")";
    host.style.pointerEvents = controls > 0.5 ? "auto" : "none";
    host.style.opacity = String(fade);
    target.style.opacity = String(1 - arrival);
    hero.style.setProperty("--controls", String(controls));
    hero.toggleAttribute("data-in-motion", controls < 0.05);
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
