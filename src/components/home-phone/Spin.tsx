"use client";

import { useSyncExternalStore } from "react";
import s from "./Spin.module.css";

const motionQuery = "(prefers-reduced-motion: reduce)";
function listenMotion(change: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
}

export function SpinButton({ onSpin }: { onSpin: () => void }) {
  const reduced = useSyncExternalStore(listenMotion, () => window.matchMedia(motionQuery).matches, () => false);
  const label = reduced ? "Повернуть на 90 градусов" : "Повернуть на 360 градусов";
  return <button type="button" aria-label={label} title={label} data-spin="" onClick={onSpin}>
    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 9a8.6 8.6 0 1 0 .1 5.9M20 4v5h-5" />
    </svg>
    {reduced ? "90°" : "360°"}
  </button>;
}

export function Sparkle({ onDone }: { onDone: () => void }) {
  return <svg data-sparkle="" className={s.burst} aria-hidden="true" viewBox="0 0 70 70"
    onAnimationEnd={onDone}>
    <path fill="var(--lime)" stroke="var(--page)" strokeWidth="1.6" d="M30 7Q30 29 53 30Q30 30 30 53Q30 30 7 30Q30 30 30 7" />
    <path fill="var(--page)" d="M56 35Q56 48 69 48Q56 48 56 61Q56 48 43 48Q56 48 56 35" />
  </svg>;
}
