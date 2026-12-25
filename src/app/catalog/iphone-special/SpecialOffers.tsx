"use client";

import { useState } from "react";
import offers from "@/lib/renewed.json";
import { CONTACTS } from "@/lib/contacts";
import styles from "../collections.module.css";

const categories = ["Все", "CPO", "CPO REPACK", "ASIS"];
const models = Array.from(new Set(offers.map(o => o.model)));
const currency = new Intl.NumberFormat("ru-RU");

export function SpecialOffers() {
  const [type, setType] = useState("Все");
  const [model, setModel] = useState("");
  const rows = offers.filter(o => (type === "Все" || o.condition === type) && (!model || o.model === model));

  return (
    <section aria-label="Модели и цены">
      <div className={styles.fields}>
        <div className={styles.tabs}>
          {categories.map(c => <button key={c} type="button" aria-pressed={type === c}
            onClick={() => setType(c)}>{c}</button>)}
        </div>
        <select aria-label="Модель iPhone" value={model} onChange={event => setModel(event.target.value)}>
          <option value="">Все модели iPhone</option>
          {models.map(m => <option key={m}>{m}</option>)}
        </select>
      </div>
      <div className={styles.bar}>
        <span role="status">{rows.length ? `Найдено вариантов — ${rows.length}` : "Нет таких вариантов"}</span>
        {(model || type !== "Все") && <button type="button" onClick={() => {setModel(""); setType("Все");}}>Сбросить</button>}
      </div>
      <ul className={styles.offers}>
        {rows.map(o => {
          const memory = o.memory.replace("GB", " ГБ").replace("TB", " ТБ");
          const region = [o.markets.join(" / "), o.sim].filter(Boolean).join(" · ");
          const label = [o.model, memory, o.color, o.condition, region].join(", ");
          const price = o.price ? currency.format(o.price) + " ₽" : "По запросу";
          const message = `Здравствуйте! Подскажите, пожалуйста, цену, состояние и наличие ${label}.`;
          return <li key={label}>
            <strong>{o.model}<small>{memory}</small></strong>
            <span>{o.color}<small>{region}</small></span>
            <span>{price}</span>
            <b>{o.condition}</b>
            <a href={CONTACTS.telegramChatUrl + "?text=" + encodeURIComponent(message)}
              aria-label={`Уточнить в Telegram, ${label}`} target="_blank" rel="noopener noreferrer">Уточнить в Telegram ↗</a>
          </li>;
        })}
      </ul>
    </section>
  );
}
