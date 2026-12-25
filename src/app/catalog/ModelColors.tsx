import Link from "next/link";
import appleRange from "@/lib/appleLineup.json";
import devices from "@/lib/deviceLineup.json";
import { CONTACTS } from "@/lib/contacts";
import { getDeviceCompareLineup } from "@/lib/catalog";
import { swatchStyle } from "@/lib/colorSwatch";
import { dysonSections } from "@/lib/dysonSections";
import styles from "./collections.module.css";

const money = new Intl.NumberFormat("ru-RU");

export async function ModelColors({apple,group}: {apple:boolean;group?:string|string[]}) {
  const lineup = apple ? appleRange : devices;
  const groups = Array.from(new Set(lineup.map(m => m.group)));
  const base = apple ? "/catalog/apple" : "/catalog/colors";
  const active = typeof group === "string" && groups.includes(group) ? group : groups[0];
  const family = lineup.filter(m => m.group === active);
  const slugs = Array.from(new Set(family.flatMap(m => m.slug ? [m.slug] : [])));
  const products = await getDeviceCompareLineup(slugs);
  const isDyson = active === "Dyson";
  const sections = isDyson ? dysonSections(family) : [{ name: active, models: family }];
  const Title = isDyson ? "h3" : "h2";
  return (
    <div className={`shop-wrap ${styles.wrap}`}>
      <nav className={styles.nav} aria-label="Каталог">
        <Link href="/catalog">← Каталог</Link>
        <Link href={apple ? "/catalog/colors" : "/catalog/apple"}>{apple ? "Другие бренды →" : "Модели Apple →"}</Link>
      </nav>
      <h1>{apple ? "Модели и цвета Apple" : "Модели и цвета"}</h1>
      <p className={styles.lead}>Выберите цвет, чтобы открыть комплектацию. Если её пока нет на витрине, можно уточнить цену и срок поставки в Telegram. Доступные цвета зависят от региона.</p>
      <nav className={styles.fields} aria-label="Линейки устройств">
        <div className={apple ? styles.tabs : styles.brands}>
          {groups.map(name => <Link prefetch={false} key={name}
            href={base + "?group=" + encodeURIComponent(name)}
            aria-current={active === name ? "page" : undefined}>{name}</Link>)}
        </div>
      </nav>
      {sections.map(({ name, models }) => (
        <div key={name} className={isDyson ? styles.family : undefined}>
          {isDyson && <h2>{name}<span aria-hidden="true">{models.length}</span></h2>}
          <div className={styles.grid}>
            {models.map(m => {
              const offers = products.find(p => p.slug === m.slug)?.offers ?? [];
              return <section className={styles.model} key={m.model}>
                <Title>{m.model}</Title>
                {m.colors.length === 0 && (m.slug && offers.length ?
                  <Link className={styles.color} prefetch={false} href={"/product/" + m.slug}>Выбрать комплектацию →</Link> :
                  <a className={styles.color} href={CONTACTS.telegramChatUrl + "?text=" + encodeURIComponent("Здравствуйте! Подскажите, пожалуйста, варианты и стоимость " + m.model + ".")} target="_blank" rel="noopener noreferrer">Уточнить варианты ↗</a>)}
                {m.colors.map(c => {
                  const item = offers.find(v => v.color === c.match || (!v.color && m.colors.length === 1));
                  const buy = item?.inStock && item.price;
                  const query = encodeURIComponent(`Здравствуйте! Подскажите, пожалуйста, цену и срок поставки ${m.model}, цвет ${c.name}.`);
                  const label = buy ? "от " + money.format(buy) + " ₽ →" : item ? "Комплектации →" : "Уточнить ↗";
                  const content = <><i aria-hidden style={swatchStyle(c.match, m.slug ?? undefined)}/>{c.name}<span>{label}</span></>;
                  return item
                    ? <Link key={c.name} prefetch={false} className={styles.color} href={`/product/${m.slug}?variant=${encodeURIComponent(item.id)}`}>{content}</Link>
                    : <a className={styles.color} key={c.name} href={CONTACTS.telegramChatUrl + "?text=" + query}
                        target="_blank" rel="noopener noreferrer" aria-label={`Уточнить в Telegram, ${m.model}, ${c.name}`}>{content}</a>;
                })}
              </section>;
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
