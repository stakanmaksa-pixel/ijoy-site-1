"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

type Choice = "allow" | "deny" | null;
type Metrika = ((id: number, method: string, ...args: unknown[]) => void) & { a?: unknown[][]; l?: number };
declare global {
  interface Window {
    ym?: Metrika;
    [flag: `disableYaCounter${number}`]: boolean | undefined;
  }
}

const changeEvent = "ijoy:analytics-change";
const sessionChoices = new Map<string, Choice>();

function readChoice(key: string): Choice {
  if (sessionChoices.has(key)) return sessionChoices.get(key) ?? null;
  let value: string | null;
  try { value = localStorage.getItem(key); }
  catch { return null; }
  return value === "allow" || value === "deny" ? value : null;
}

function subscribe(listener: () => void) {
  window.addEventListener(changeEvent, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(changeEvent, listener);
    window.removeEventListener("storage", listener);
  };
}

export function StoreAnalytics({ counter }: { counter: number }) {
  const key = "ijoy:metrics:v1:" + counter;
  const pathname = usePathname();
  const publicPage = !!pathname && !/^\/(?:admin|api)(?:\/|$)/.test(pathname);
  const choice = useSyncExternalStore(subscribe, () => readChoice(key), () => null);
  const [settings, setSettings] = useState(false);
  const lastPage = useRef("");
  const enabled = publicPage && choice === "allow";
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const client = window;
    const flag = `disableYaCounter${counter}` as const;
    client[flag] = false;
    let active = true;
    let initialized = false;
    const script = document.createElement("script");
    function start() {
      if (!active || readChoice(key) !== "allow" || !client.ym) return;
      client.ym(counter, "init", {
        defer: true, webvisor: false, clickmap: false, trackLinks: false,
        accurateTrackBounce: false, sendTitle: false, disableYtm: true,
      });
      initialized = true;
      setReady(true);
    }
    if (client.ym && !client.ym.a) start();
    else {
      if (!client.ym) {
        const queue: Metrika = (...args) => { queue.a?.push(args); };
        queue.a = [];
        queue.l = Date.now();
        client.ym = queue;
      }
      script.async = true;
      script.src = "https://mc.yandex.ru/metrika/tag.js";
      script.referrerPolicy = "origin";
      script.onload = start;
      document.head.appendChild(script);
    }
    return () => {
      active = false;
      script.onload = null;
      script.remove();
      client[flag] = true;
      if (initialized) client.ym?.(counter, "destruct");
      setReady(false);
      lastPage.current = "";
    };
  }, [enabled, counter, key]);

  useEffect(() => {
    if (!enabled || !ready || !pathname || lastPage.current === pathname || readChoice(key) !== "allow") return;
    const client = window;
    client.ym?.(counter, "hit", location.origin + pathname, { referer: lastPage.current || location.origin });
    lastPage.current = pathname;
  }, [counter, enabled, key, pathname, ready]);

  function choose(value: Exclude<Choice, null>) {
    try { localStorage.setItem(key, value); sessionChoices.delete(key); }
    catch { sessionChoices.set(key, value); }
    window.dispatchEvent(new Event(changeEvent));
    setSettings(false);
  }

  if (!publicPage) return null;
  return (
    <div className="bg-(--surface) px-4 pb-4 text-center text-sm text-foreground">
      <button type="button" className="underline" onClick={() => setSettings(true)}>Настройки аналитики</button>
      {(settings || choice === null) && (
        <section aria-label="Настройки аналитики" className="fixed inset-x-3 bottom-3 z-[70] mx-auto max-w-xl rounded-2xl border border-(--line) bg-(--surface) p-5 text-left text-foreground shadow-lg">
          <h2 className="font-display font-semibold">Разрешить Яндекс Метрику?</h2>
          <p className="mt-2">Мы считаем посещения страниц, чтобы улучшать каталог. Метрика использует cookies. Выбор можно изменить внизу страницы.</p>
          <Link className="mt-2 inline-block underline" href="/legal/privacy">Политика конфиденциальности</Link>
          <div className="mt-4 flex flex-wrap gap-3">
            {(["deny", "allow"] as const).map(value => (
              <button key={value} type="button" onClick={() => choose(value)} className="min-h-11 rounded-xl border border-brand px-4 py-2 font-semibold text-brand hover:bg-(--selected)">
                {value === "allow" ? "Разрешить" : "Только необходимые"}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
