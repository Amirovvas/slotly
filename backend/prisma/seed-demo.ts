// Demo studios for the catalog (idempotent: an existing slug is skipped).
// Run: npm run db:seed:demo
//
// Goes through the real services, so every studio gets what the website would create:
// default branch hours (Mon–Sat 09:00–20:00), OWNER membership, specialist accounts
// with roles, and service assignments. Owner: the test owner account.
// Specialists get Supabase accounts with random passwords that are NOT printed — they are
// demo staff, nobody signs in as them.
import { prisma } from "../src/config/prisma.js";
import { businessRepository } from "../src/repositories/business.repository.js";
import { userRepository } from "../src/repositories/user.repository.js";
import { businessService } from "../src/services/business.service.js";
import { catalogService, specialistService } from "../src/services/catalog.service.js";
import { toCurrentUser } from "../src/services/user.service.js";
import { createBusinessBody, createSpecialistBody, serviceBody } from "../src/validators/business.validators.js";

const OWNER_EMAIL = "slotly.owner.test@example.com";

interface DemoStudio {
  slug: string;
  name: string;
  category: string;
  description: string;
  address: string;
  services: { name: string; durationMinutes: number; price: number }[];
  masters: { fullName: string; email: string; position: string }[];
}

const studios: DemoStudio[] = [
  {
    slug: "nail-studio-kiev",
    name: "Nail Studio на Киевской",
    category: "nails",
    description: "Маникюр и педикюр с покрытием, стерильные инструменты, спокойная атмосфера.",
    address: "ул. Киевская, 112",
    services: [
      { name: "Маникюр с покрытием", durationMinutes: 90, price: 1200 },
      { name: "Педикюр с покрытием", durationMinutes: 90, price: 1500 },
      { name: "Снятие покрытия и маникюр", durationMinutes: 60, price: 800 },
    ],
    masters: [
      { fullName: "Айгерим Токтогулова", email: "demo.master.1@example.com", position: "Мастер маникюра" },
      { fullName: "Нурия Абдыкадырова", email: "demo.master.2@example.com", position: "Мастер маникюра" },
    ],
  },
  {
    slug: "barbershop-chui",
    name: "Барбершоп на Чуй",
    category: "hair",
    description: "Мужские стрижки, оформление бороды и бритьё опасной бритвой.",
    address: "пр. Чуй, 155",
    services: [
      { name: "Мужская стрижка", durationMinutes: 45, price: 600 },
      { name: "Стрижка и борода", durationMinutes: 60, price: 900 },
      { name: "Бритьё опасной бритвой", durationMinutes: 45, price: 700 },
    ],
    masters: [
      { fullName: "Бекзат Осмонов", email: "demo.master.3@example.com", position: "Барбер" },
      { fullName: "Эрлан Жумабеков", email: "demo.master.4@example.com", position: "Барбер" },
    ],
  },
  {
    slug: "massage-toktogula",
    name: "Массажный кабинет на Токтогула",
    category: "massage",
    description: "Классический и расслабляющий массаж, стоун-терапия.",
    address: "ул. Токтогула, 89",
    services: [
      { name: "Массаж спины", durationMinutes: 60, price: 1500 },
      { name: "Общий массаж", durationMinutes: 90, price: 2500 },
      { name: "Стоун-терапия", durationMinutes: 90, price: 3000 },
    ],
    masters: [{ fullName: "Гульнара Исаева", email: "demo.master.5@example.com", position: "Массажист" }],
  },
  {
    slug: "cosmetology-ibraimova",
    name: "Кабинет косметолога на Ибраимова",
    category: "skin",
    description: "Чистки, пилинги и уходовые процедуры для лица.",
    address: "ул. Ибраимова, 103",
    services: [
      { name: "Чистка лица", durationMinutes: 60, price: 2500 },
      { name: "Пилинг", durationMinutes: 45, price: 2000 },
      { name: "Уход с маской", durationMinutes: 45, price: 1800 },
    ],
    masters: [{ fullName: "Айана Садыкова", email: "demo.master.6@example.com", position: "Косметолог" }],
  },
  {
    slug: "fitness-bokonbaeva",
    name: "Фитнес-студия на Боконбаева",
    category: "fitness",
    description: "Персональные тренировки, растяжка и пробные занятия для новичков.",
    address: "ул. Боконбаева, 120",
    services: [
      { name: "Персональная тренировка", durationMinutes: 60, price: 1500 },
      { name: "Пробное занятие", durationMinutes: 45, price: 500 },
      { name: "Растяжка", durationMinutes: 60, price: 1000 },
    ],
    masters: [
      { fullName: "Тимур Алиев", email: "demo.master.7@example.com", position: "Тренер" },
      { fullName: "Динара Касымова", email: "demo.master.8@example.com", position: "Тренер" },
    ],
  },
];

/** The owner's roles/memberships change after each studio — reload before the next service call. */
async function loadOwner() {
  const owner = await userRepository.findByEmail(OWNER_EMAIL);
  if (!owner) throw new Error(`Owner account ${OWNER_EMAIL} not found — sign in with it once first.`);
  return toCurrentUser(owner);
}

async function main() {
  const categories = await businessRepository.listCategories();
  let created = 0;

  for (const studio of studios) {
    if (await prisma.business.findUnique({ where: { slug: studio.slug }, select: { id: true } })) {
      console.log(`skip  ${studio.name} (already exists)`);
      continue;
    }
    const categoryId = categories.find((c) => c.slug === studio.category)?.id;

    const business = await businessService.create(
      await loadOwner(),
      createBusinessBody.parse({
        name: studio.name,
        slug: studio.slug,
        description: studio.description,
        categoryId,
        branch: { name: "Основной филиал", address: studio.address, city: "Bishkek" },
      }),
    );
    const owner = await loadOwner();
    const branch = await prisma.branch.findFirstOrThrow({ where: { businessId: business.id }, select: { id: true } });

    const serviceIds: string[] = [];
    for (const service of studio.services) {
      const saved = await catalogService.create(owner, business.id, serviceBody.parse(service));
      serviceIds.push(saved.id);
    }

    for (const master of studio.masters) {
      await specialistService.create(
        owner,
        business.id,
        createSpecialistBody.parse({ ...master, branchId: branch.id, serviceIds, role: "SPECIALIST" }),
      );
    }

    created++;
    console.log(`added ${studio.name}: ${studio.services.length} services, ${studio.masters.length} specialists`);
  }

  console.log(`Done: ${created} new studio(s).`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
