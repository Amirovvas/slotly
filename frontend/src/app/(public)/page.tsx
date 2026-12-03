import { HomeHero } from "@/features/businesses/components/HomeHero";
import { HomeSections } from "@/features/businesses/components/HomeSections";
import styles from "./page.module.scss";

export default function HomePage() {
  return (
    <div className={styles.page}>
      <HomeHero />
      <HomeSections />
    </div>
  );
}
