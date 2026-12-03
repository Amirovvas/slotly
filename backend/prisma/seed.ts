// Reference data seed (idempotent). Run: npm run db:seed
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL! }) });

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
    await prisma.businessCategory.upsert({ where: { slug: c.slug }, create: c, update: { name: c.name, icon: c.icon } });
  }
  console.log(`Seeded ${categories.length} categories`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
