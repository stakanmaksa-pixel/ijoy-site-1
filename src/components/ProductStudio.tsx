"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { colorLabel, colorToHex } from "@/lib/colorSwatch";
import type { PhoneScene } from "./home-phone/scene";
import { Sparkle, SpinButton } from "./home-phone/Spin";
import { ShopIcon } from "./ShopIcon";
import styles from "./product.module.css";
import s from "./ProductStudio.module.css";

export type StudioFinish = { color: string; photo: string };
export function supportsStudio(slug: string, color?: string | null): color is string {
  return slug === "iphone-18-pro" && !!color && /^(glacier|silver|black|burgundy)$/i.test(color);
}

export function ColorHold({ previous, held, onHold }: {
  previous?: string;
  held: boolean;
  onHold: (value: boolean) => void;
}) {
  useEffect(() => {
    if (!held) return;
    const release = () => onHold(false);
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", release);
    return () => {
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", release);
    };
  }, [held, onHold]);

  const release = () => onHold(false);
  return <button type="button" className={s.hold} data-compare-color={previous ?? ""}
    aria-pressed={held} disabled={!previous} title={previous && "Сравнить с цветом " + colorLabel(previous)}
    onPointerDown={event => {
      if (!previous || !event.isPrimary || event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      onHold(true);
    }}
    onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release} onBlur={release}
    onContextMenu={event => event.preventDefault()}
    onKeyDown={event => {
      if (event.key === "Escape") release();
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        if (previous && !event.repeat) onHold(true);
      }
    }}
    onKeyUp={event => {
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        release();
      }
    }}>
    {previous && <span className={s.tone} style={{ backgroundColor: colorToHex(previous, "iphone-18-pro") }} />}
    {!previous ? "Выберите второй цвет для сравнения" : held ? "Отпустите для возврата" : "Удерживайте для сравнения"}
    {previous && <span className="sr-only"> с цветом {colorLabel(previous)}</span>}
  </button>;
}

type View = "photo" | "loading" | "3d" | "paused" | "failed";
type Connection = EventTarget & { saveData?: boolean };

export function ProductStudio({ name, color, preview, onEndPreview, children }: {
  name: string;
  color: string;
  preview?: string;
  onEndPreview: () => void;
  children: ReactNode;
}) {
  const [view, setView] = useState<View>("photo");
  const [turns, setTurns] = useState(0);
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<PhoneScene | null>(null);
  const shown = preview ?? color;
  const latest = useRef(shown);
  const running = view === "3d" || view === "paused" || view === "loading";
  const ready = view === "3d";
  const active = ready || view === "loading";

  useEffect(() => {
    latest.current = shown;
    scene.current?.setColor(shown);
  }, [shown]);

  // Keep the same scene across changes of finish, memory, SIM and temporary photo views.
  useEffect(() => {
    if (!running || !host.current) return;
    const container = host.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: Connection }).connection;
    let cancelled = false;
    const fail = () => {
      if (!cancelled) setView("failed");
    };
    const check = () => {
      if (connection?.saveData) fail();
    };
    const celebrate = () => {
      if (!cancelled && !reduced.matches) setTurns(n => n + 1);
    };
    async function start() {
      if (connection?.saveData) return fail();
      const { createScene } = await import("./home-phone/scene");
      if (cancelled) return;
      const initial = latest.current;
      const viewer = await createScene(container, initial, fail, celebrate);
      if (cancelled) return viewer.dispose();
      scene.current = viewer;
      if (initial !== latest.current) viewer.setColor(latest.current);
      setView(current => current === "loading" ? "3d" : current);
    }
    connection?.addEventListener("change", check);
    void start().catch(fail);
    return () => {
      cancelled = true;
      connection?.removeEventListener("change", check);
      scene.current?.dispose();
      scene.current = null;
    };
  }, [running]);

  return <div className={s.viewer} data-viewer="" data-view={view === "paused" ? "photo" : view}
    data-color={shown} data-selected-color={color}>
    <div hidden={ready}>{children}</div>
    <div className={s.modelArea} hidden={!active}>
      <div className={styles.stage}>
        <div ref={host} data-model="" className={s.model} role="img" aria-label={name + ", " + colorLabel(shown)} />
        {turns > 0 && <Sparkle key={turns} onDone={() => setTurns(0)} />}
      </div>
    </div>
    <div role="status" className={s.status}>
      {preview ? <><span className={s.prefix}>Для сравнения · </span>{colorLabel(preview)}</> : view === "loading" ? "Загружаем 3D…"
        : view === "failed" ? "3D недоступно · показано фото" : null}
    </div>
    <div className={s.bar} onKeyDown={event => {
      if (!ready || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        scene.current?.turn(event.key === "ArrowLeft" ? -Math.PI / 4 : Math.PI / 4);
      }
    }}>
      <div role="group" aria-label="Вид товара" className={s.switcher}>
        <button type="button" data-view-mode="photo" aria-pressed={!active}
          onClick={() => { onEndPreview(); setTurns(0); setView(ready || view === "paused" ? "paused" : "photo"); }}>Фото</button>
        <button type="button" data-view-mode="3d" aria-pressed={active}
          onClick={() => { onEndPreview(); if (!active) setView(view === "paused" ? "3d" : "loading"); }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5M12 12v10" />
          </svg>3D
        </button>
      </div>
      {ready && <div role="group" className={s.turn} aria-label="Вращение телефона" data-rotation="">
        <button type="button" aria-label="Повернуть влево" onClick={() => scene.current?.turn(-Math.PI / 4)}>
          <ShopIcon name="arrow" size={18} />
        </button>
        <SpinButton onSpin={() => scene.current?.spin()} />
        <button type="button" aria-label="Повернуть вправо" onClick={() => scene.current?.turn(Math.PI / 4)}>
          <ShopIcon name="arrow" size={18} />
        </button>
      </div>}
    </div>
  </div>;
}
