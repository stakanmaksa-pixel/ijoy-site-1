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
  const [requests, setRequests] = useState(0);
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
    const desktop = matchMedia("(min-width: 768px)");
    const net = (navigator as Navigator & { connection?: NetworkInfo }).connection;
    let generation = 0;
    let removeMotion: (() => void) | undefined;

    async function updateMotion() {
      removeMotion?.();
      removeMotion = undefined;
      const viewer = scene.current;
      if (!viewer) return;
      viewer.setProgress(0);
      if (reduced.matches || !desktop.matches) return;
      try {
        const { followScroll } = await import("./scroll");
        if (scene.current === viewer && desktop.matches && !reduced.matches && !removeMotion) {
          removeMotion = followScroll(source, container, viewer);
        }
      } catch {
        // Rotation controls are independent of the optional scroll effect.
      }
    }

    function clear() {
      generation++;
      removeMotion?.();
      removeMotion = undefined;
      scene.current?.dispose();
      scene.current = null;
    }
    async function update(framesOnly = false) {
      clear();
      const id = generation;
      if (net?.saveData && !requests) return setView("optional");
      setView("loading");
      const failed = () => {
        if (generation !== id) return;
        if (!framesOnly) return void update(true);
        clear();
        setView("failed");
      };
      try {
        const { createScene } = await import("./scene");
        if (id !== generation) return;
        const initial = current.current;
        const viewer = await createScene(container, initial, failed, () => {
          if (id === generation && !source.closest("[data-in-motion]")) setTurns(n => n + 1);
        }, framesOnly);
        if (id !== generation) return viewer.dispose();
        scene.current = viewer;
        if (initial !== current.current) viewer.setColor(current.current);
        if (id !== generation) return;
        setView("ready");
        if (requests && !framesOnly) viewer.spin();
        void updateMotion();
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
    reduced.addEventListener("change", updateMotion);
    desktop.addEventListener("change", updateMotion);
    net?.addEventListener("change", onNetworkChange);
    update();
    return () => {
      clear();
      reduced.removeEventListener("change", updateMotion);
      desktop.removeEventListener("change", updateMotion);
      net?.removeEventListener("change", onNetworkChange);
    };
  }, [requests]);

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
    {view === "optional" && <button className={s.activate} type="button" onClick={() => setRequests(n => n + 1)}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5M12 12v10" />
      </svg> Рассмотреть в 3D
    </button>}
    {view === "loading" && requests > 0 && <span className={s.activate} role="status">Загружаем 3D…</span>}
    {view === "failed" && <button className={s.activate} type="button" onClick={() => setRequests(n => n + 1)}>
      Повторить загрузку 3D
    </button>}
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
