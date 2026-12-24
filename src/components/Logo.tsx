"use client";

import Link from "next/link";
import { useRef } from "react";
import s from "./Logo.module.css";

export function Logo({ className = "" }: { className?: string }) {
  const glint = useRef<HTMLSpanElement>(null);

  function lightScreen() {
    const glass = glint.current;
    if (!glass || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    glass.getAnimations?.().forEach(animation => animation.cancel());
    glass.animate?.(
      [{ transform: "translateX(-100%)" }, { transform: "translateX(100%)" }],
      { duration: 540, easing: "ease-in-out" },
    );
  }

  return (
    <Link href="/" className={`flex shrink-0 items-center ${className}`}
      onPointerEnter={event => { if (event.pointerType !== "touch") lightScreen(); }}
      onPointerDown={event => { if (event.pointerType === "touch") lightScreen(); }}
      onFocus={event => { if (event.currentTarget.matches(":focus-visible")) lightScreen(); }}>
      <span className="relative flex shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element -- локальный векторный логотип */}
        <img
          src="/brand/logo-macbook.svg"
          alt="Айджой"
          width={850}
          height={520}
          className="h-16 w-auto shrink-0 sm:h-18"
        />
        <span className={s.screen} aria-hidden="true">
          <span ref={glint} className={s.glint} data-logo-glint="" />
        </span>
      </span>
    </Link>
  );
}
