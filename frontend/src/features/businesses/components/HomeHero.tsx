import { SearchBar } from "@/components/layout/SearchBar/SearchBar";
import styles from "./HomeHero.module.scss";

/** Home opens with the thing people come for: finding a free slot. No cover art, no fake reviews. */
export function HomeHero() {
  return (
    <section className={styles.hero}>
      <h1 className={styles.title}>
        Запишитесь к&nbsp;мастеру
        <br />
        на&nbsp;свободное время
      </h1>
      <p className={styles.lead}>Салоны, барберы, массаж и&nbsp;косметологи рядом. Расписание видно сразу — звонить и&nbsp;переписываться не&nbsp;нужно.</p>
      <SearchBar className={styles.search} />
    </section>
  );
}
