import type { Metadata } from "next";
import Link from "next/link";
import { SpecialOffers } from "./SpecialOffers";
import styles from "../collections.module.css";

export const metadata: Metadata = { title: "Восстановленные и обменные iPhone" };

export default function SpecialPage() {
  return (
    <div className={`shop-wrap ${styles.wrap}`}>
      <nav className={styles.nav} aria-label="Каталог">
        <Link href="/catalog?category=telefony">← Все телефоны</Link>
        <Link href="/catalog/apple">Модели Apple →</Link>
      </nav>
      <h1>Восстановленные и обменные iPhone</h1>
      <dl className={styles.guide}>
        <div><dt>CPO</dt><dd>Восстановленный iPhone в белой коробке.</dd></div>
        <div><dt>CPO REPACK</dt><dd>Восстановленный iPhone, переупакованный в оригинальную коробку.</dd></div>
        <div><dt>ASIS</dt><dd>Обменный iPhone в оригинальной коробке.</dd></div>
      </dl>
      <SpecialOffers />
      <p className={styles.help}>Перед заказом уточните у менеджера состояние, комплектацию, гарантию и наличие выбранного iPhone.</p>
    </div>
  );
}
