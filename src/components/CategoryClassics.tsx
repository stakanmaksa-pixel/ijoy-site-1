"use client";

import { useEffect, useId, useRef, useState } from "react";
import s from "./CategoryClassics.module.css";

type Props = { slug: string; src: string };
type Art = { id: string; src: string };

// Each mask uses the native pixel coordinates of its category photograph.
// The display and the chassis share a single hinge at y=558.
function MacBook({ id, src }: Art) {
  return <span className={s.mac}>
    <span className={s.display}><svg viewBox="0 0 980 654">
      <defs>
        <clipPath id={id + "panel"}>
          <path d="M142 558Q139 551 139 540V100Q139 73 166 73H814Q841 73 841 100V540Q841 551 838 558Z"/>
        </clipPath>
        <linearGradient id={id + "gloss"} x1="0" y1="0" x2="1" y2=".6">
          <stop stopColor="#747985" stopOpacity=".45"/><stop offset=".44" stopColor="#22222b" stopOpacity=".04"/>
          <stop offset=".45" stopColor="#090812" stopOpacity=".5"/><stop offset="1" stopColor="#0d0a1a" stopOpacity=".9"/>
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id}panel)`}>
        <image href={src} width="980" height="654"/>
        <g className={s.dimmer}>
          <rect x="153" y="88" width="674" height="438" rx="9" fill="#060610"/>
          <rect x="140" y="74" width="700" height="463" fill={`url(#${id}gloss)`}/>
        </g>
      </g>
    </svg></span>
    <svg viewBox="0 0 980 654">
      <defs><clipPath id={id + "base"}>
        <path d="M69 557.5H911V563Q911 578 898 578H870L867 582H819L815 578H166L162 582H115L110 578H82Q69 578 69 563Z"/>
      </clipPath></defs>
      <image href={src} width="980" height="654" clipPath={`url(#${id}base)`}/>
    </svg>
  </span>;
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));
function smooth(n: number) {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
}

function AirPods({ id, src }: Art) {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const body = box.current!;
    const root = body.closest("[data-category-motion]");
    if (!root) return;
    const lid = body.querySelector<HTMLElement>("." + s.lid)!;
    const inside = body.querySelector<HTMLElement>("." + s.inside)!;
    const buds = body.querySelectorAll<SVGGElement>("[data-earbud]");
    const light = body.querySelector<SVGCircleElement>("." + s.status)!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, last = 0, progress = 0, speed = 0, goal = 0;

    // Both sides of the hinge share a timeline. Reversing a partly open case
    // also reverses the lift, so the lid can never close on an earbud.
    function paint(t: number) {
      const outer = clamp(t / .28);
      const inner = clamp((t - .26) / .32);
      const angle = 88 * (1 - Math.cos(outer * Math.PI / 2));
      body.style.transform = "translateY(" + (-12 + 12 * smooth(t / .86)) + "%)";
      lid.style.transform = "rotateX(" + angle + "deg)";
      lid.style.opacity = String(1 - smooth((outer - .89) / .11));
      inside.style.transform = "rotateX(" + (-88 * (1 - Math.sin(inner * Math.PI / 2))) + "deg)";
      inside.style.opacity = String(smooth(inner / .12));
      buds.forEach((bud, i) => {
        const rise = smooth((t - .27 - i * .06) / .67);
        const arc = Math.sin(rise * Math.PI);
        const dx = (i ? 1 : -1) * (6 * rise + 12 * arc);
        bud.setAttribute("transform", `translate(${dx} ${316 - 326 * rise - 25 * arc})`);
      });
      light.style.opacity = String(smooth((t - .43) / .23));
    }

    function step(now: number) {
      const dt = Math.max(0, Math.min(64, now - last));
      last = now;
      const direction = goal ? 1 : -1;
      speed += (direction - speed) * (1 - Math.exp(-dt / 48));
      progress = clamp(progress + speed * dt / 965);
      paint(progress);
      if (progress === goal) {
        speed = frame = 0;
      } else {
        frame = requestAnimationFrame(step);
      }
    }
    function update() {
      goal = root?.getAttribute("data-engaged") === "true" ? 1 : 0;
      if (reduced.matches || document.hidden || progress === goal) {
        cancelAnimationFrame(frame);
        speed = frame = 0;
        progress = goal;
        paint(progress);
      } else if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(step);
      }
    }
    const observer = new MutationObserver(update);
    observer.observe(root, { attributes: true, attributeFilter: ["data-engaged"] });
    document.addEventListener("visibilitychange", update);
    reduced.addEventListener("change", update);
    update();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", update);
      reduced.removeEventListener("change", update);
    };
  }, []);

  return <span className={s.pods} ref={box}>
    <span className={s.inside}><svg viewBox="0 0 752 636">
      <defs>
        <clipPath id={id + "hinge"}>
          <path d="M192 276C192 235 223 207 277 207H475C529 207 560 235 560 276C560 324 518 361 463 361H289C234 361 192 324 192 276Z"/>
        </clipPath>
        <linearGradient id={id + "well"} x1=".2" y1="0" x2=".6" y2="1">
          <stop stopColor="#afb2bd"/><stop offset=".7" stopColor="#dadce1"/><stop offset="1" stopColor="#e9ebf2"/>
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id}hinge)`}>
        <image href={src} width="752" height="636"/>
        {[0, 1].map(n => <g key={n} transform={n ? "translate(752 0) scale(-1 1)" : undefined}>
          <path d="M223 260V202H299V230Z" fill="#f1f2f7"/>
          <path d="M218 283C218 245 245 216 280 216C306 216 329 234 358 261Q374 273 371 306Q370 322 355 322H266Q218 322 218 283Z" fill={`url(#${id}well)`}/>
        </g>)}
      </g>
    </svg></span>
    <svg viewBox="0 0 752 636">
      <defs>
        <clipPath id={id + "mouth"}><path d="M0 0H752V362H0Z"/></clipPath>
        <clipPath id={id + "left"}>
          <path d="M240 163C218 147 207 124 216 95C224 68 250 50 280 58C306 64 345 95 349 114C354 143 337 185 306 185L289 185V270Q289 282 278 283H251Q240 282 240 270Z"/>
        </clipPath>
        <clipPath id={id + "right"}>
          <path d="M512 163C534 147 545 124 536 95C528 68 502 50 472 58C446 64 407 95 403 114C398 143 415 185 446 185L463 185V270Q463 282 474 283H501Q512 282 512 270Z"/>
        </clipPath>
        <clipPath id={id + "body"}>
          <path d="M191 361H561V471C561 557 512 598 437 598H315C240 598 191 557 191 471Z"/>
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}mouth)`}>
        <g data-earbud="left" transform="translate(0 316)"><image href={src} width="752" height="636" clipPath={`url(#${id}left)`}/></g>
        <g data-earbud="right" transform="translate(0 316)"><image href={src} width="752" height="636" clipPath={`url(#${id}right)`}/></g>
      </g>
      <image href={src} width="752" height="636" clipPath={`url(#${id}body)`}/>
      <circle cx="376" cy="394" r="8" fill="#e7e8ee"/>
      <circle cx="376" cy="394" r="8" fill="#18c877" className={s.status}/>
    </svg>
    <span className={s.lid}><svg viewBox="0 0 752 636">
      <image href="/home/airpods-lid.svg" x="191" y="236" width="370" height="126"/>
    </svg></span>
  </span>;
}

function Watch({ id, src }: Art) {
  const ref = useRef<HTMLSpanElement>(null);
  const [time, setTime] = useState("");
  const secondHand = useRef<SVGGElement>(null);
  useEffect(() => {
    const root = ref.current?.closest("[data-category-motion]");
    if (!root) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;
    const update = () => {
      window.clearTimeout(timer);
      const now = new Date();
      const seconds = now.getSeconds() + now.getMilliseconds() / 1000;
      const hand = secondHand.current;
      if (root.getAttribute("data-engaged") !== "true" || document.hidden) {
        // Keep the correct angle through the outgoing face crossfade.
        hand?.setAttribute("transform", `rotate(${seconds * 6})`);
        return;
      }
      const pad = (n: number) => String(n).padStart(2, "0");
      setTime(pad(now.getHours()) + ":" + pad(now.getMinutes()));
      const sweep = hand?.getAnimations?.()[0];
      if (sweep) {
        sweep.currentTime = seconds * 1000;
        hand?.removeAttribute("transform");
      } else {
        hand?.setAttribute("transform", `rotate(${seconds * 6})`);
      }
      // Re-synchronise only on minute boundaries, never on a background tab.
      timer = window.setTimeout(update, (60 - seconds) * 1000);
    };
    const observer = new MutationObserver(update);
    observer.observe(root, { attributes: true, attributeFilter: ["data-engaged"] });
    document.addEventListener("visibilitychange", update);
    reduced.addEventListener("change", update);
    update();
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
      reduced.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return <span ref={ref} className={s.watch}>
    <svg viewBox="0 0 350 350">
      <defs>
        <clipPath id={id + "body"}>
          <path d="M111 0H231C235 41 244 43 257 53Q285 73 285 112Q299 97 299 128Q299 155 285 144V236Q285 276 256 298C236 314 236 319 231 349H111C106 319 106 314 86 298Q56 276 56 236V114Q56 73 85 53C98 43 107 41 111 0Z"/>
        </clipPath>
      </defs>
      <image href={src} width="350" height="350" clipPath={`url(#${id}body)`}/>
      <g className={s.face}>
        <rect x="76" y="61" width="190" height="226" rx="48" fill="#080910"/>
        <text x="171" y="150" textAnchor="middle" fill="#fff" textLength="168" lengthAdjust="spacingAndGlyphs" className={s.time}>{time}</text>
        <g transform="translate(128 213) rotate(-90)" fill="none" strokeLinecap="round" strokeWidth="9">
          {["#ff375f", "#baff34", "#38d9fe"].map((color, i) => <g key={color} stroke={color}>
            <circle r={35 - 11 * i} opacity=".22"/>
            <circle className={s.ring} r={35 - 11 * i} pathLength="100" strokeDasharray="100 100"/>
          </g>)}
        </g>
        <g transform="translate(214 213)">
          <circle r="38" fill="#22232e"/>
          {Array.from({ length: 12 }, (_, i) =>
            <path key={i} d="M0 -34V-28" stroke={i % 3 === 0 ? "#fff" : "#9496a8"} strokeWidth="3" transform={`rotate(${i * 30})`}/>)}
          <g ref={secondHand} className={s.sweep}>
            <circle r="34" fill="none"/>
            <path d="M0 -33V9" stroke="#ff9e38" strokeWidth="5" strokeLinecap="round"/>
            <circle r="5" fill="#ff9e38"/>
          </g>
        </g>
      </g>
    </svg>
  </span>;
}

export function CategoryClassics({ slug, src }: Props) {
  const id = "device" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return <span className={s.device} aria-hidden="true">
    {slug === "chasy" ? <Watch src={src} id={id}/> : slug === "naushniki" ? <AirPods src={src} id={id}/> : <MacBook src={src} id={id}/>}
  </span>;
}
