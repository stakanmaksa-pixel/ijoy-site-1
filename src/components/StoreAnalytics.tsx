"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { CONTACTS } from "@/lib/contacts";
import { campaignQuery, measurementPath, shopCounter, shopOrigin } from "@/lib/storeAttribution";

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
  function sync(event: StorageEvent) {
    if (event.key === null) sessionChoices.clear();
    else sessionChoices.delete(event.key);
    listener();
  }
  window.addEventListener(changeEvent, listener);
  window.addEventListener("storage", sync);
  window.addEventListener("pageshow", listener);
  return () => {
    window.removeEventListener(changeEvent, listener);
    window.removeEventListener("storage", sync);
    window.removeEventListener("pageshow", listener);
  };
}

// A single in-flight download, even if consent changes while the script loads.
// Never enqueue init, hits or goals before checking the live consent again.
let loading: Promise<Metrika | undefined> | undefined;
function loadMetrika(): Promise<Metrika | undefined> {
  if (loading) return loading;
  if (window.ym && !window.ym.a) return Promise.resolve(window.ym);
  // A blocked tag can also "succeed" with an empty response. In that case the
  // bootstrap function must never retain a hit for possible later delivery.
  const queue: Metrika = (...args) => { queue.a?.push(args); };
  if (!window.ym) {
    queue.a = [];
    queue.l = Date.now();
    window.ym = queue;
  }
  loading = new Promise<Metrika | undefined>((resolve) => {
    const script = document.createElement("script");
    function finish(ym?: Metrika) {
      script.remove();
      if (!ym) {
        loading = undefined;
        if (window.ym === queue) delete window.ym;
      }
      resolve(ym);
    }
    script.async = true;
    script.referrerPolicy = "no-referrer";
    script.src = "https://mc.yandex.ru/metrika/tag.js";
    script.onload = () => {
      // The official tag normally keeps the bootstrap function and subscribes
      // to its array by replacing push. An empty script leaves it untouched.
      const current = window.ym;
      const ready = current !== queue ||
        (typeof queue.a?.push === "function" && queue.a.push !== Array.prototype.push);
      finish(ready ? current : undefined);
    };
    script.onerror = () => finish();
    document.head.appendChild(script);
  });
  return loading;
}

type Goal = "ijoy_tg_manager" | "ijoy_phone_click" | "ijoy_copy_variant" | "ijoy_copy_cart";

export function StoreAnalytics({ counter, campaignId }: { counter: number; campaignId?: string }) {
  const key = "ijoy:metrics:v3:" + counter;
  const pathname = usePathname();
  const publicPage = !!pathname && !/^\/(?:admin|api)(?:\/|$)/i.test(pathname);
  const choice = useSyncExternalStore(subscribe, () => readChoice(key), () => null);
  const [settings, setSettings] = useState(false);
  const enabled = !!measurementPath(pathname) && choice === "allow";
  const firstQuery = useRef<string | null>(null);
  const sendPage = useRef<(() => void) | null>(null);

  // null means "not inspected yet", "" means "never re-read this document's tags".
  // The root layout survives changes to the catalog query, including router.push.
  useLayoutEffect(() => {
    function discard() { firstQuery.current = ""; }
    if (!measurementPath(pathname) || readChoice(key) === "deny") discard();
    if (firstQuery.current === null) {
      firstQuery.current = campaignQuery(location.search, campaignId);
    }
    window.addEventListener("pagehide", discard);
    return () => window.removeEventListener("pagehide", discard);
  }, [campaignId, choice, key, pathname]);

  useEffect(() => {
    if (!enabled || (counter === shopCounter && location.origin !== shopOrigin)) return;
    const flag = `disableYaCounter${counter}` as const;
    let active = true;
    let initialized = false;
    let lastPath = "";

    function allowed() {
      return active && readChoice(key) === "allow" && !!measurementPath(location.pathname);
    }
    function hit() {
      const path = measurementPath(location.pathname);
      if (!initialized || !path || !allowed() || window[flag] || lastPath === location.pathname) return;
      const address = location.origin + path + (firstQuery.current ?? "");
      firstQuery.current = "";
      lastPath = location.pathname;
      try { window.ym?.(counter, "hit", address, { referer: location.origin + "/" }); } catch { /* Optional analytics. */ }
    }
    function goal(id: Goal) {
      if (!initialized || !allowed() || window[flag]) return;
      try { window.ym?.(counter, "reachGoal", id); } catch { /* Do not block a customer action. */ }
    }
    function clicked(event: MouseEvent) {
      if (!event.isTrusted || event.defaultPrevented || !(event.target instanceof Element)) return;
      const link = event.target.closest("a[href]");
      if (!(link instanceof HTMLAnchorElement) || link.username || link.password) return;
      if (link.href === CONTACTS.phoneHref) goal("ijoy_phone_click");
      else if (link.origin + link.pathname === CONTACTS.telegramChatUrl) goal("ijoy_tg_manager");
    }
    function copied(event: Event) {
      if (!(event instanceof CustomEvent)) return;
      if (event.detail === "variant") goal("ijoy_copy_variant");
      if (event.detail === "cart") goal("ijoy_copy_cart");
    }

    window[flag] = false;
    void loadMetrika().then(ym => {
      const path = measurementPath(location.pathname);
      if (!ym || !path || !allowed() || window[flag]) return;
      ym(counter, "init", {
        // An empty referrer falls back to document.referrer in the SDK.
        // Use the bare store origin, including on the initial settings request.
        defer: true, url: location.origin + path, referrer: location.origin + "/",
        webvisor: false, clickmap: false, trackLinks: false, trackHash: false,
        accurateTrackBounce: false, sendTitle: false, disableYtm: true,
      });
      initialized = true;
      sendPage.current = hit;
      hit();
      document.addEventListener("click", clicked);
      document.addEventListener("ijoy:selection-copied", copied);
    }).catch(() => { if (active) window[flag] = true; });

    return () => {
      active = false;
      sendPage.current = null;
      document.removeEventListener("click", clicked);
      document.removeEventListener("ijoy:selection-copied", copied);
      try {
        if (initialized) window.ym?.(counter, "destruct");
      } catch { /* Also disable the counter if the SDK fails. */ }
      window[flag] = true;
    };
  }, [counter, enabled, key]);

  useEffect(() => { sendPage.current?.(); }, [pathname]);

  function choose(value: Exclude<Choice, null>) {
    if (value === "deny") firstQuery.current = "";
    try { localStorage.setItem(key, value); sessionChoices.delete(key); }
    catch {
      sessionChoices.set(key, value);
      // A full store might still allow removal of a stale permission.
      if (value === "deny") {
        try { localStorage.removeItem(key); } catch { /* Memory only. */ }
      }
    }
    window.dispatchEvent(new Event(changeEvent));
    setSettings(false);
  }

  if (!publicPage) return null;
  return (
    <div className="bg-(--surface) px-4 pb-4 text-center text-sm text-foreground">
      <button type="button" className="underline" onClick={() => setSettings(true)}>Настройки аналитики</button>
      {(settings || (choice === null && !!measurementPath(pathname))) && (
        <section aria-label="Настройки аналитики" className="fixed inset-x-3 bottom-3 z-[70] max-h-[85dvh] max-w-xl overflow-y-auto rounded-2xl border border-(--line) bg-(--surface) p-4 text-left text-foreground shadow-lg sm:p-5">
          <h2 className="font-display font-semibold">Разрешить аналитику?</h2>
          <p className="mt-2">С вашего согласия Яндекс Метрика использует cookies и данные об устройстве для статистики просмотров, переходов из рекламы, нажатий на телефон и чат, копирования комплектации и корзины.</p>
          <p className="mt-2">Магазин работает и без аналитики. Изменить выбор можно внизу страницы.</p>
          <Link className="mt-2 inline-block underline underline-offset-4" href="/legal/privacy#metrika" target="_blank" rel="noopener noreferrer">Какие данные получает Яндекс</Link>
          <div className="mt-3 flex flex-wrap gap-2 sm:gap-3">
            {(["deny", "allow"] as const).map(value => (
              <button key={value} type="button" onClick={() => choose(value)} className="min-h-11 min-w-28 flex-1 rounded-xl border border-(--line) px-2 py-2 font-semibold text-foreground hover:bg-(--selected) sm:px-4">
                {value === "allow" ? "Разрешить" : "Отказаться"}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
