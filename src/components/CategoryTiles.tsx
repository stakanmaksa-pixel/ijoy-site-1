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
function connection() {
  return (navigator as Navigator & { connection?: EventTarget & { saveData?: boolean } }).connection;
}

function PhoneTile({ active, src }: { active: boolean; src: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const renderer = useRef<PhoneRenderer | null>(null);
  const angle = useRef(0);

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
    }
    async function sync() {
      if (net?.saveData || reduced.matches) return clear();
      if (!nearby) return;
      const selected = hero?.querySelector<HTMLElement>('[data-color][aria-pressed="true"]');
      const color = selected?.dataset.color?.toLowerCase() || "black";
      if (color === finish) return;
      finish = color;
      const id = ++generation;
      try {
        const view = await frameRenderer(color);
        if (id !== generation) return view.dispose();
        view.resize(320, 480);
        view.draw(0, 1, angle.current);
        renderer.current?.canvas.remove();
        renderer.current?.dispose();
        renderer.current = view;
        host.append(view.canvas);
      } catch {
        if (id === generation) clear();
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      nearby = entry.isIntersecting;
      void sync();
    }, { rootMargin: "160px" });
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
    if (!active) return;
    const reduced = matchMedia(reduce);
    if (reduced.matches) return;
    const host = box.current!;
    let frame = 0;
    const start = performance.now();
    function draw(value: number) {
      angle.current = value;
      renderer.current?.draw(0, 1, value);
      host.dispatchEvent(new CustomEvent("ijoy:category-turn", { bubbles: true, detail: value }));
    }
    function turn(now: number) {
      const t = Math.max(0, Math.min(1, (now - start) / 1700));
      draw(Math.PI * 2 * t * t * (3 - 2 * t));
      if (t < 1) frame = requestAnimationFrame(turn);
    }
    function stop() {
      cancelAnimationFrame(frame);
      draw(0);
    }
    reduced.addEventListener("change", stop);
    frame = requestAnimationFrame(turn);
    return () => {
      reduced.removeEventListener("change", stop);
      stop();
    };
  }, [active]);
  return <span className={styles.phone} ref={box}>
    <Image alt="" src={src} width={280} height={280} sizes="(max-width:767px) 25vw, 150px" />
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
    const auto = matchMedia("((hover: none) or (pointer: coarse)) and (prefers-reduced-motion: no-preference)");
    const nodes = Array.from(grid.current!.querySelectorAll<HTMLAnchorElement>("[data-category]"));
    const visible = new Set<Element>();
    let timer = 0, current: HTMLAnchorElement | undefined;
    function advance() {
      const allowed = auto.matches && !document.hidden && !manual;
      if (allowed && current && visible.has(current)) return;
      window.clearTimeout(timer);
      current = undefined;
      setDemo("");
      if (!allowed) return;
      const next = nodes.find(node => visible.has(node) && !played.current.has(node.dataset.category!)
        && !(node.dataset.category === "telefony" && connection()?.saveData));
      if (!next) return;
      current = next;
      // Give a fast flick time to pass. Never delay or intercept the link.
      timer = window.setTimeout(() => {
        const slug = next.dataset.category!;
        setDemo(slug);
        timer = window.setTimeout(() => {
          played.current.add(slug);
          current = undefined;
          advance();
        }, slug === "telefony" ? 1970 : slug === "chasy" ? 2250 : 1600);
      }, 290);
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio >= .72) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      advance();
    }, { rootMargin: "-66px 0px 0px", threshold: [0, .72] });
    nodes.forEach(node => observer.observe(node));
    document.addEventListener("visibilitychange", advance);
    auto.addEventListener("change", advance);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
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
