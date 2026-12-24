"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ShopIcon } from "../ShopIcon";
import { Sparkle, SpinButton } from "./Spin";
import type { PhoneScene } from "./scene";
import s from "../home.module.css";

type View = "poster" | "optional" | "loading" | "ready" | "failed";
type NetworkInfo = EventTarget & { saveData?: boolean };

export function PhoneViewer({ name, color }: { name: string; color: string }) {
  const [view, setView] = useState<View>("poster");
  const [requested, setRequested] = useState(false);
  const [turns, setTurns] = useState(0);
  const scene = useRef<PhoneScene | null>(null);
  const host = useRef<HTMLDivElement>(null);
  const origin = useRef<HTMLDivElement>(null);
  const current = useRef(color);
  const finish = color.toLowerCase();

  useEffect(() => {
    current.current = color;
    scene.current?.setColor(color);
  }, [color]);

  useEffect(() => {
    const source = origin.current!;
    const container = host.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const net = (navigator as Navigator & { connection?: NetworkInfo }).connection;
    let generation = 0;
    let removeMotion: (() => void) | undefined;

    function clear() {
      generation++;
      removeMotion?.();
      removeMotion = undefined;
      scene.current?.dispose();
      scene.current = null;
    }
    async function update() {
      clear();
      const id = generation;
      if (net?.saveData && !requested) return setView("optional");
      setView("loading");
      const failed = () => {
        if (generation !== id) return;
        clear();
        setView("failed");
      };
      try {
        const { createScene } = await import("./scene");
        if (id !== generation) return;
        const initial = current.current;
        const viewer = await createScene(container, initial, failed, () => {
          if (id === generation && !source.closest("[data-in-motion]")) setTurns(n => n + 1);
        });
        if (id !== generation) return viewer.dispose();
        scene.current = viewer;
        if (initial !== current.current) viewer.setColor(current.current);
        setView("ready");
        if (requested) viewer.spin();
        if (reduced.matches) return;
        const { followScroll } = await import("./scroll");
        if (id === generation) removeMotion = followScroll(source, container, viewer);
      } catch {
        failed();
      }
    }
    // The browser also reports ordinary changes in latency and bandwidth.
    // Keep the user's rotation and WebGL resources when only those change.
    let saving = net?.saveData;
    function onNetworkChange() {
      if (saving === net?.saveData) return;
      saving = net?.saveData;
      update();
    }
    reduced.addEventListener("change", update);
    net?.addEventListener("change", onNetworkChange);
    update();
    return () => {
      clear();
      reduced.removeEventListener("change", update);
      net?.removeEventListener("change", onNetworkChange);
    };
  }, [requested]);

  return <div className={s.viewer} data-view={view}>
    <div className={s.origin} ref={origin}>
      <div className={s.poster} data-finish={finish}>
        <Image data-poster="" src={"/catalog/product-photos/september-2026/iphone-18-pro-" + finish + ".jpg"}
          alt={name + ", " + color} width={finish === "glacier" ? 557 : 712}
          height={finish === "glacier" ? 666 : 856} loading="eager" unoptimized fetchPriority="high" />
      </div>
      <div ref={host} data-model="" className={s.model} aria-hidden="true" />
      {view === "ready" && turns > 0 && <Sparkle key={turns} onDone={() => setTurns(0)} />}
    </div>
    {view === "optional" && <button className={s.activate} type="button" onClick={() => setRequested(true)}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5M12 12v10" />
      </svg> Рассмотреть в 3D
    </button>}
    {view === "loading" && requested && <span className={s.activate} role="status">Загружаем 3D…</span>}
    {view === "failed" && requested && <span className={s.activate} role="status">3D недоступно</span>}
    {view === "ready" && <div className={s.turn} role="group" aria-label="Вращение телефона" data-rotation=""
      onKeyDown={event => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();
          scene.current?.turn(event.key === "ArrowRight" ? Math.PI / 4 : -Math.PI / 4);
        }
        if (event.key === "Home") {
          event.preventDefault();
          scene.current?.reset();
        }
      }}>
      <button type="button" aria-label="Повернуть влево" onClick={() => scene.current?.turn(-Math.PI / 4)}>
        <ShopIcon name="arrow" size={21} />
      </button>
      <SpinButton onSpin={() => scene.current?.spin()} />
      <button type="button" aria-label="Повернуть вправо" onClick={() => scene.current?.turn(Math.PI / 4)}>
        <ShopIcon name="arrow" size={21} />
      </button>
    </div>}
  </div>;
}
