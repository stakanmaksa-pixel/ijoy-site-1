"use client";

import { useState } from "react";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import { colorToHex } from "@/lib/colorSwatch";
import { memoryLabel, regionLabel } from "@/lib/variantLabels";
import { ShopIcon } from "./ShopIcon";
import { PhoneViewer } from "./home-phone/PhoneViewer";
import s from "./home.module.css";

type Offer = { id: string; color: string; memory: string; region: string; price: number };

export function FeaturedPhone({ offers, name, slug }: { offers: Offer[]; name: string; slug: string }) {
  const [picked, setPicked] = useState<string>();
  const active = offers.find(v => v.id === picked) ?? offers[0];
  const href = "/product/" + slug + "?variant=" + encodeURIComponent(active.id);
  return <section className={s.hero} aria-labelledby="featured-title" data-hero="">
    <div className={s.copy}>
      <h1 id="featured-title">{name}</h1>
      <p className={s.spec} data-spec="">{memoryLabel(active.memory)} <span>·</span> {regionLabel(active.region)} <span>·</span> <b>{active.color}</b></p>
    </div>
    <PhoneViewer name={name} color={active.color} />
    <div className={s.colors} role="group" aria-label="Цвет корпуса">
      {offers.map(offer => <button key={offer.id} type="button" aria-pressed={offer === active}
        aria-label={offer.color} data-color={offer.color} title={offer.color} onClick={() => setPicked(offer.id)}>
        <span style={{ backgroundColor: colorToHex(offer.color, slug) }} />
      </button>)}
    </div>
    <div className={s.buy}>
      <p className={s.price} aria-live="polite" data-price={active.price}>{formatPrice(active.price)}</p>
      <Link href={href} data-variant={active.id} className={s.choose}>Выбрать вариант <ShopIcon name="arrow" size={22} /></Link>
    </div>
  </section>;
}
