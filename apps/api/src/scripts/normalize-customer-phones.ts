/**
 * Одноразовая нормализация телефонов уже созданных гостей (customers.phone)
 * к каноническому виду "+998XXXXXXXXX". Запуск из корня apps/api:
 *   npx dotenv -e ../../.env -- tsx src/scripts/normalize-customer-phones.ts
 */
import { PrismaClient } from "@prisma/client";
import { normalizePhone } from "../shared/phone";

const prisma = new PrismaClient();

async function main() {
  // Платформенный доступ, чтобы RLS не блокировал чтение/обновление.
  await prisma.$executeRaw`SELECT set_config('app.is_platform_admin', 'true', false)`;

  const customers = await prisma.customer.findMany({ select: { id: true, tenantId: true, phone: true } });

  let changed = 0;
  let skipped = 0;
  for (const c of customers) {
    const normalized = normalizePhone(c.phone);
    if (normalized === c.phone) continue;

    try {
      await prisma.customer.update({
        where: { id: c.id },
        data: { phone: normalized },
      });
      changed += 1;
      console.log(`updated ${c.id}: ${c.phone} -> ${normalized}`);
    } catch (err) {
      // вероятно, конфликт уникальности [tenantId, phone] с уже нормализованным дублем
      skipped += 1;
      console.warn(`skip ${c.id} (${c.phone} -> ${normalized}):`, (err as Error).message);
    }
  }

  console.log(`\nDone: ${changed} updated, ${skipped} skipped (conflict), ${customers.length} total.`);
}

main()
  .catch((err) => {
    console.error("Failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });