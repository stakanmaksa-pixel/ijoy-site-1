"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CategoryAccessories } from "./CategoryAccessories";
import { CategoryClassics } from "./CategoryClassics";
import { frameRenderer } from "./home-phone/frames";
import type { PhoneRenderer } from "./home-phone/scene";
import s from "./home.module.css";
import styles from "./CategoryTiles.module.css";

type Tile = readonly [string, string, string];
const reduce = "(prefers-reduced-motion: reduce)";
const turnTime = 2050;
const circle = Math.PI * 2;

// Gentle acceleration and braking with an even sweep across the screen side.
function sweep(t: number) {
  const ramp = .18;
  if (t < ramp) return t * t / (2 * ramp * (1 - ramp));
  if (t > 1 - ramp) return 1 - (1 - t) ** 2 / (2 * ramp * (1 - ramp));
  return (t - ramp / 2) / (1 - ramp);
}

function connection() {
  return (navigator as Navigator & { connection?: EventTarget & { saveData?: boolean } }).connection;
}

function PhoneTile({ active, src }: { active: boolean; src: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const renderer = useRef<PhoneRenderer | null>(null);
  const angle = useRef(0);
  const [still, setStill] = useState(src);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = box.current!;
    const hero = document.querySelector("[data-hero]");
    const net = connection();
    const reduced = matchMedia(reduce);
    let nearby = false, finish = "", generation = 0;
    function clear() {
      generation++;
      finish = "";
      renderer.current?.canvas.remove();
      renderer.current?.dispose();
      renderer.current = null;
      angle.current = 0;
      setReady(false);
    }
    async function sync() {
      if (!nearby) return;
      const selected = hero?.querySelector<HTMLElement>('[data-color][aria-pressed="true"]');
      const color = selected?.dataset.color?.toLowerCase() || "black";
      if (!/^(glacier|silver|black|burgundy)$/.test(color)) return clear();
      setStill("/home/turn/still-" + color + ".webp");
      if (net?.saveData || reduced.matches) return clear();
      if (color === finish) return;
      clear();
      finish = color;
      const id = generation;
      try {
        const view = await frameRenderer(color, "tile");
        if (id !== generation) return view.dispose();
        view.resize(132, 198);
        view.draw(0, 0, angle.current);
        renderer.current = view;
        host.append(view.canvas);
        setReady(true);
      } catch {
        if (id === generation) clear();
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      nearby = entry.isIntersecting;
      void sync();
    }, { rootMargin: "320px" });
    observer.observe(host);
    const colorChange = new MutationObserver(sync);
    if (hero) colorChange.observe(hero, { subtree: true, attributes: true, attributeFilter: ["aria-pressed"] });
    reduced.addEventListener("change", sync);
    net?.addEventListener("change", sync);
    return () => {
      clear();
      observer.disconnect();
      colorChange.disconnect();
      reduced.removeEventListener("change", sync);
      net?.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    if (!ready || matchMedia(reduce).matches) return;
    const from = angle.current;
    if (!active && !from) return;
    // On a brief hover, return by the short arc rather than snapping home.
    const travel = active ? circle - from : (from > Math.PI ? circle : 0) - from;
    const duration = active ? turnTime * travel / circle : 190 + 280 * Math.abs(travel) / Math.PI;
    let frame = 0;
    let elapsed = 0, last: number | undefined;
    function turn(now: number) {
      // A stalled main thread should not skip straight to the final pose.
      elapsed += Math.min(80, now - (last ?? now));
      last = now;
      const t = Math.min(1, elapsed / duration);
      angle.current = t === 1 ? 0 : from + travel * sweep(t);
      renderer.current?.draw(0, 0, angle.current);
      if (t < 1) frame = requestAnimationFrame(turn);
      else if (active) box.current?.dispatchEvent(new Event("ijoy:turn-complete", { bubbles: true }));
    }
    frame = requestAnimationFrame(turn);
    return () => cancelAnimationFrame(frame);
  }, [active, ready]);
  return <span className={styles.phone} ref={box} data-ready={ready || undefined}>
    <Image alt="" src={still} width={252} height={378} unoptimized />
  </span>;
}

export function CategoryTiles({ tiles }: { tiles: readonly Tile[] }) {
  const grid = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState("");
  const [focus, setFocus] = useState("");
  const [demo, setDemo] = useState("");
  const manual = focus || hover;
  const played = useRef(new Set<string>());

  useEffect(() => {
    const auto = matchMedia("(hover: none) and (prefers-reduced-motion: no-preference), (pointer: coarse) and (prefers-reduced-motion: no-preference)");
    const root = grid.current!;
    const nodes = Array.from(root.querySelectorAll<HTMLAnchorElement>("[data-category]"));
    const visible = new Set<Element>();
    let timer = 0, current: HTMLAnchorElement | undefined;
    function available(node: HTMLAnchorElement) {
      if (!visible.has(node)) return false;
      if (node.dataset.category === "telefony" && !node.querySelector("[data-ready]")) return false;
      // IntersectionObserver alone cannot see a fixed consent panel over a tile.
      const rect = node.getBoundingClientRect();
      return node.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height * .7));
    }
    function nextReady() {
      return nodes.find(node => !played.current.has(node.dataset.category!) && available(node));
    }
    function finishAfter(slug: string, delay: number) {
      timer = window.setTimeout(() => {
        played.current.add(slug);
        current = undefined;
        advance();
      }, delay);
    }
    function onTurnComplete() {
      if (current?.dataset.category === "telefony") finishAfter("telefony", 220);
    }
    function advance() {
      const allowed = auto.matches && !document.hidden && !manual;
      if (allowed && current && available(current)) return;
      window.clearTimeout(timer);
      current = undefined;
      setDemo("");
      if (!allowed) return;
      current = nextReady();
      if (!current) return;
      // Give a fast flick time to pass. Never delay or intercept the link.
      timer = window.setTimeout(() => {
        // A higher-priority tile may have finished decoding during the pause.
        // Don't interrupt another animation once it has actually started.
        current = nextReady();
        if (!current) return;
        const slug = current.dataset.category!;
        setDemo(slug);
        if (slug !== "telefony") finishAfter(slug, slug === "chasy" ? 2200 : 1760);
      }, 300);
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio >= .85) visible.add(entry.target);
        if (entry.intersectionRatio < .5) {
          visible.delete(entry.target);
          played.current.delete((entry.target as HTMLElement).dataset.category!);
        }
      }
      advance();
    }, { rootMargin: "-66px 0px -24px", threshold: [0, .5, .85] });
    nodes.forEach(node => observer.observe(node));
    const readiness = new MutationObserver(advance);
    readiness.observe(root, { subtree: true, attributes: true, attributeFilter: ["data-ready"] });
    root.addEventListener("ijoy:turn-complete", onTurnComplete);
    let check = 0;
    const afterLayout = () => {
      if (!auto.matches || !visible.size) return;
      window.clearTimeout(check);
      check = window.setTimeout(advance, 120);
    };
    window.addEventListener("ijoy:analytics-change", afterLayout);
    window.addEventListener("scroll", afterLayout, { passive: true });
    document.addEventListener("visibilitychange", advance);
    auto.addEventListener("change", advance);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(check);
      readiness.disconnect();
      observer.disconnect();
      root.removeEventListener("ijoy:turn-complete", onTurnComplete);
      window.removeEventListener("ijoy:analytics-change", afterLayout);
      window.removeEventListener("scroll", afterLayout);
      document.removeEventListener("visibilitychange", advance);
      auto.removeEventListener("change", advance);
    };
  }, [manual, tiles]);

  return <div ref={grid} className={s.tiles + " " + styles.grid} data-tiles="" data-count={tiles.length}>
    {tiles.map(([slug, title, src]) => {
      const active = (manual || demo) === slug;
      return <Link key={slug} href={"/catalog?category=" + slug} className={s.tile}
        data-category={slug} data-active={active ? "" : undefined}
        onPointerEnter={e => { if (e.pointerType === "mouse") setHover(slug); }}
        onPointerLeave={() => setHover("")}
        onFocus={e => { if (e.currentTarget.matches(":focus-visible")) setFocus(slug); }}
        onBlur={() => setFocus("")}>
        <span className={s.visual} data-phone-target={slug === "telefony" ? "" : undefined}>
          <span aria-hidden="true" className={styles.art} data-category-motion={slug} data-engaged={active || undefined}>
            {slug === "telefony" ? <PhoneTile active={active} src={src} />
              : ["noutbuki", "naushniki", "chasy"].includes(slug)
                ? <CategoryClassics slug={slug} src={src} />
                : <CategoryAccessories slug={slug} src={src} />}
          </span>
        </span>
        <span>{title}</span>
      </Link>;
    })}
  </div>;
}
