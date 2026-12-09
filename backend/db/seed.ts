import { pool } from "../src/config/db.js";

const categories = [
  { slug: "hair", name: "Волосы и укладка", icon: "scissors" },
  { slug: "nails", name: "Ногти и красота", icon: "sparkle" },
  { slug: "massage", name: "Массаж и спа", icon: "leaf" },
  { slug: "skin", name: "Кожа и эстетика", icon: "face" },
  { slug: "fitness", name: "Фитнес и движение", icon: "fitness" },
  { slug: "health", name: "Здоровье и велнес", icon: "heart" },
];

async function main() {
  for (const c of categories) {
    await pool.query(
      `INSERT INTO business_categories (slug, name, icon) VALUES ($1, $2, $3)
       ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, icon = EXCLUDED.icon`,
      [c.slug, c.name, c.icon],
    );
  }
  console.log(`Seeded ${categories.length} categories`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
