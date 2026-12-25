import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { PhoneScene } from "./scene";

gsap.registerPlugin(ScrollTrigger);

export function followScroll(source: HTMLElement, host: HTMLElement, scene: PhoneScene) {
  const hero = source.closest<HTMLElement>("[data-hero]")!;
  const row = hero.parentElement?.querySelector<HTMLElement>("[data-tiles]");
  const target = row?.querySelector<HTMLElement>("[data-phone-target]");
  const state = { progress: 0 };
  // Both renderers use the same angle, but only one owns the tile at a time.
  // A continuous crossfade would leave a double image on a paused scroll.
  let angle = 0, onTile = false;
  const preview = (e: Event) => {
    angle = (e as CustomEvent<number>).detail;
    if (onTile) scene.setPreview(angle);
  };
  target?.addEventListener("ijoy:category-turn", preview);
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
    if (!target || !row) return scene.setProgress(p);

    // On mobile the price and buy button sit directly in the path. Keep the
    // phone in its hero until it leaves the viewport, then switch in place.
    // The first tile sits on the far left under the section heading. End the
    // long diagonal in the open space and switch into the tile, so pausing or
    // scrolling back never leaves a phone on top of text or another category.
    const acrossTitle = !mobile && dx < -hero.clientWidth * 0.33;
    onTile = p >= (mobile ? 0.88 : acrossTitle ? 0.75 : 0.95);
    const travel = onTile ? 1 : mobile ? 0 : acrossTitle ? p * 0.82 : p;
    scene.setProgress(onTile ? 1 : p);
    scene.setPreview(onTile ? angle : 0);
    const fade = onTile ? 1 : mobile ? clamp((0.88 - p) / 0.13)
      : acrossTitle ? clamp((0.72 - p) / 0.21) : 1;
    const size = 1 - (1 - scale) * (mobile ? travel : p * (1.35 - 0.35 * p));
    const controls = mobile ? clamp((0.76 - p) * 6) : 1 - clamp(p * 5);
    const displayScale = onTile ? scale : size;
    host.style.transform = "translate3d(" + dx * travel + "px," + dy * travel + "px,0) scale(" + displayScale + ")";
    host.style.pointerEvents = controls > 0.5 ? "auto" : "none";
    host.style.opacity = String(fade);
    host.style.transition = "none";
    target.style.opacity = onTile ? "0" : "1";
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
    target?.removeEventListener("ijoy:category-turn", preview);
    scene.setPreview(0);
    tween.scrollTrigger?.kill();
    tween.kill();
    for (const key of ["transform", "opacity", "pointer-events", "transition"]) host.style.removeProperty(key);
    hero.removeAttribute("data-in-motion");
    hero.style.removeProperty("--controls");
    target?.style.removeProperty("opacity");
  };
}
