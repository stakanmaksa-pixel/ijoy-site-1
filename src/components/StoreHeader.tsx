"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CatalogNavNode } from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import { useFavoriteVariantIds } from "@/lib/favorites";
import { comparisonHref, useComparisonSlugs } from "@/lib/comparison";
import { CONTACTS, STORE_HOURS } from "@/lib/contacts";
import { NAV_LINKS } from "@/lib/nav";
import { Logo } from "./Logo";
import { ShopIcon } from "./ShopIcon";
import s from "./store-header.module.css";

type Level = { node: CatalogNavNode; scroll: number; index: number };

const subscribeHydration = () => () => {};

export function StoreHeader({ tree }: { tree: CatalogNavNode[] }) {
  const count = useCart().reduce((sum, line) => sum + line.quantity, 0);
  const cartIcon = useRef<HTMLSpanElement>(null);
  const previousCount = useRef<number | null>(null);
  const hydrated = useSyncExternalStore(subscribeHydration, () => true, () => false);
  const compared = useComparisonSlugs();
  const links = [
    { href: comparisonHref(compared), name: "compare", label: "Сравнение", count: compared.length },
    { href: "/favorites", name: "heart", label: "Избранное", count: useFavoriteVariantIds().length },
    { href: "/cart", name: "cart", label: "Корзина", count },
  ] as const;
  const path = usePathname();
  const params = useSearchParams();
  const query = path === "/catalog" ? params.get("q") || "" : "";
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [levels, setLevels] = useState<Level[]>([]);
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const current = levels.at(-1)?.node;

  useEffect(() => {
    // The first browser snapshot restores the existing cart, including after a reload.
    if (!hydrated) return;
    const before = previousCount.current;
    previousCount.current = count;
    if (before === null || count <= before || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bounce = cartIcon.current?.querySelector("svg")?.animate?.([
      { transform: "translateY(0)" },
      { transform: "translateY(-4px)", offset: .36 },
      { transform: "translateY(1px)", offset: .73 },
      { transform: "translateY(0)" },
    ], { duration: 360, easing: "ease-out" });
    return () => bounce?.cancel();
  }, [count, hydrated]);

  useEffect(() => {
    const scroll = () => setScrolled(window.scrollY > 64);
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    return () => window.removeEventListener("scroll", scroll);
  }, []);

  function close() { dialog.current?.close(); }
  function changeLevel(node?: CatalogNavNode, index = 0) {
    const previous = levels.at(-1);
    setLevels(node ? [...levels, { node, scroll: list.current?.scrollTop ?? 0, index }] : levels.slice(0, -1));
    requestAnimationFrame(() => {
      if (!list.current) return;
      list.current.scrollTop = node ? 0 : previous?.scroll ?? 0;
      const target = node ? dialog.current?.querySelector("button") :
        list.current.querySelector<HTMLElement>('[data-item="' + previous?.index + '"]');
      target?.focus({ preventScroll: true });
    });
  }

  return <header className={s.header} data-compact={scrolled && !searchOpen}>
    <div className={s.bar}>
      <div className={"shop-wrap " + s.row}>
        <Logo className={s.logo} />
        <button ref={trigger} className={s.menu} aria-label="Меню каталога" aria-expanded={menuOpen} aria-haspopup="dialog"
          onClick={() => { setLevels([]); setMenuOpen(true); dialog.current?.showModal(); if (list.current) list.current.scrollTop = 0; }}>
          <ShopIcon name="menu" size={20} /><span>Каталог</span>
        </button>
        <button type="button" className={s.reveal} aria-label="Открыть поиск" onClick={() => {
          setSearchOpen(true);
          requestAnimationFrame(() => input.current?.focus());
        }}><ShopIcon name="search" /></button>
        <form className={s.search} action="/catalog" role="search" onBlur={e => {
          if (!e.currentTarget.contains(e.relatedTarget)) setSearchOpen(false);
        }} onFocus={() => setSearchOpen(true)} onKeyDown={e => {
          if (e.key === "Escape" && scrolled) { setSearchOpen(false); trigger.current?.focus(); }
        }}>
          <input key={path + query} name="q" defaultValue={query} ref={input} type="search"
            maxLength={256} placeholder="Модель, цвет или память" aria-label="Поиск по каталогу" />
          <button type="submit" aria-label="Найти"><ShopIcon name="search" /></button>
        </form>
        <a href={CONTACTS.phoneHref} className={s.phone} aria-label={"Позвонить " + CONTACTS.phone}>
          <ShopIcon name="phone" /><span>{CONTACTS.phone}<small>Ежедневно {STORE_HOURS}</small></span>
        </a>
        <nav className={s.actions} aria-label="Покупки">
          {links.map(link => <Link key={link.href} href={link.href} aria-current={path === link.href.split("?")[0] ? "page" : undefined}
            aria-label={link.label + ", " + link.count} className={link.href === "/cart" ? s.cart : undefined}>
            <span ref={link.name === "cart" ? cartIcon : undefined}><ShopIcon name={link.name} size={24} />
              {(link.count > 0 || link.href === "/cart") && <b>{link.count}</b>}</span>
            <small>{link.label}</small>
          </Link>)}
        </nav>
      </div>
    </div>
    <dialog className={s.dialog} ref={dialog} aria-labelledby="menu-title"
      onClose={() => { setMenuOpen(false); trigger.current?.focus({ preventScroll: true }); }}
      onClick={e => { if (e.target === e.currentTarget || (e.target as Element).closest("a")) close(); }}>
      <div className={s.drawer}>
        <div className={s.top}>
          {current && <button aria-label="Назад" onClick={() => changeLevel()}><ShopIcon name="back" />Назад</button>}
          <h2 id="menu-title">{current?.label ?? "Меню"}</h2>
          <button aria-label="Закрыть" onClick={close}><ShopIcon name="close" /></button>
        </div>
        <div className={s.list} ref={list}>
          {!current && <div className={s.quick}>{links.slice(0, 2).map(link =>
            <Link href={link.href} key={link.href}><ShopIcon name={link.name} size={19} />{link.label}{link.count ? " (" + link.count + ")" : ""}</Link>)}</div>}
          {(!current || current.href) && <Link className={s.all} href={current?.href ?? "/catalog#categories"}>
            {!current ? "Все категории" : current.href === "/catalog?category=telefony" ? "Все телефоны" : "Все модели"}<ShopIcon name="arrow" size={19} />
          </Link>}
          {menuOpen && (current?.children ?? tree).map((child, i) => child.children?.length ?
            <button key={i} data-item={i} onClick={() => changeLevel(child, i)}>{child.label}<ShopIcon name="next" size={18} /></button> :
            <Link key={i} data-item={i} href={child.href ?? "/catalog"}>{child.label}</Link>)}
          {!current && <nav aria-label="Информация">{NAV_LINKS.map(link =>
            <Link key={link.href} href={link.href}>{link.label}</Link>)}
            <a href={CONTACTS.phoneHref}>{CONTACTS.phone}</a></nav>}
        </div>
      </div>
    </dialog>
  </header>;
}
