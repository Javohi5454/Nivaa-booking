import { PrismaClient, TableShape } from "@prisma/client";
import { hash } from "@node-rs/argon2";

const prisma = new PrismaClient();

const DEMO_TENANT_SLUG = "demo";
const DEMO_ADMIN_EMAIL = "admin@demo.nivaa.local";
const DEMO_ADMIN_PASSWORD = "DemoPassword123!";

const PERMISSIONS = [
  { key: "tenant:manage", description: "Manage tenant settings" },
  { key: "users:manage", description: "Manage users and roles" },
  { key: "restaurants:manage", description: "Manage restaurants" },
  { key: "bookings:manage", description: "Manage bookings" },
];

async function main() {
  console.log("Seeding demo tenant...");

  // Run as platform admin so RLS (if enforced for this DB role) doesn't block inserts.
  await prisma.$executeRaw`SELECT set_config('app.is_platform_admin', 'true', false)`;

  const tenant = await prisma.tenant.upsert({
    where: { slug: DEMO_TENANT_SLUG },
    update: {},
    create: {
      name: "Demo Restaurant Group",
      slug: DEMO_TENANT_SLUG,
      status: "ACTIVE",
      plan: "starter",
      settings: {},
    },
  });
  console.log(`Tenant ready: ${tenant.id} (${tenant.slug})`);

  const permissions = [];
  for (const perm of PERMISSIONS) {
    const p = await prisma.permission.upsert({
      where: { key: perm.key },
      update: {},
      create: perm,
    });
    permissions.push(p);
  }
  console.log(`Permissions ready: ${permissions.length}`);

  let adminRole = await prisma.role.findFirst({
    where: { tenantId: tenant.id, name: "admin" },
  });
  if (!adminRole) {
    adminRole = await prisma.role.create({
      data: {
        tenantId: tenant.id,
        name: "admin",
        description: "Full access to tenant resources",
      },
    });
  }
  console.log(`Role ready: ${adminRole.id} (${adminRole.name})`);

  for (const perm of permissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: { roleId: adminRole.id, permissionId: perm.id },
      },
      update: {},
      create: { roleId: adminRole.id, permissionId: perm.id },
    });
  }
  console.log("Role permissions linked");

  const passwordHash = await hash(DEMO_ADMIN_PASSWORD);

  const adminUser = await prisma.user.upsert({
    where: {
      tenantId_email: { tenantId: tenant.id, email: DEMO_ADMIN_EMAIL },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      email: DEMO_ADMIN_EMAIL,
      passwordHash,
      firstName: "Demo",
      lastName: "Admin",
      status: "ACTIVE",
    },
  });
  console.log(`Admin user ready: ${adminUser.id} (${adminUser.email})`);

  await prisma.userRole.upsert({
    where: {
      userId_roleId: { userId: adminUser.id, roleId: adminRole.id },
    },
    update: {},
    create: { userId: adminUser.id, roleId: adminRole.id },
  });
  console.log("Admin user linked to admin role");

  const restaurant = await prisma.restaurant.upsert({
    where: {
      tenantId_slug: { tenantId: tenant.id, slug: "demo-restaurant" },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      name: "Demo Restaurant",
      slug: "demo-restaurant",
      status: "ACTIVE",
      description: "A sample restaurant for local development and demos.",
      phone: "+998901234567",
      address: "Amir Temur Street 1",
      district: "Yunusabad",
      city: "Tashkent",
      country: "UZ",
      averageCheck: 150000,
      depositEnabled: false,
      settings: {},
    },
  });
  console.log(`Restaurant ready: ${restaurant.id} (${restaurant.slug})`);

  // --- Floor-plan demo data: Floor -> Hall -> Zone -> tables -----------------
  // The layout endpoint (/restaurants/:id/layout) returns an empty array unless
  // the restaurant has RestaurantTable rows, which are bound to a Zone.
  const zoneName = "Основной зал";
  let floor = await prisma.floor.findFirst({
    where: { restaurantId: restaurant.id, name: zoneName },
  });
  if (!floor) {
    floor = await prisma.floor.create({
      data: { tenantId: tenant.id, restaurantId: restaurant.id, name: zoneName, sortOrder: 1 },
    });
  }

  let hall = await prisma.hall.findFirst({
    where: { restaurantId: restaurant.id, name: zoneName },
  });
  if (!hall) {
    hall = await prisma.hall.create({
      data: { tenantId: tenant.id, restaurantId: restaurant.id, floorId: floor.id, name: zoneName, sortOrder: 1 },
    });
  }

  let zone = await prisma.zone.findFirst({
    where: { restaurantId: restaurant.id, name: zoneName },
  });
  if (!zone) {
    zone = await prisma.zone.create({
      data: {
        tenantId: tenant.id,
        restaurantId: restaurant.id,
        hallId: hall.id,
        name: zoneName,
        isVip: false,
        isTerrace: false,
        color: "#b58a4a",
      },
    });
  }

  const demoTables: {
    label: string;
    shape: TableShape;
    x: number;
    y: number;
    width: number;
    height: number;
    capacityMin: number;
    capacityMax: number;
  }[] = [
    { label: "Стол 1", shape: "RECTANGLE", x: 80, y: 80, width: 120, height: 90, capacityMin: 2, capacityMax: 4 },
    { label: "Стол 2", shape: "RECTANGLE", x: 260, y: 80, width: 120, height: 90, capacityMin: 2, capacityMax: 4 },
    { label: "Стол 3", shape: "CIRCLE", x: 440, y: 100, width: 90, height: 90, capacityMin: 4, capacityMax: 6 },
    { label: "Стол 4", shape: "RECTANGLE", x: 80, y: 240, width: 140, height: 100, capacityMin: 4, capacityMax: 6 },
    { label: "Стол 5", shape: "RECTANGLE", x: 280, y: 240, width: 140, height: 100, capacityMin: 4, capacityMax: 6 },
    { label: "Стол 6", shape: "OVAL", x: 480, y: 250, width: 110, height: 80, capacityMin: 6, capacityMax: 8 },
    { label: "Стол 7", shape: "RECTANGLE", x: 90, y: 400, width: 180, height: 110, capacityMin: 6, capacityMax: 10 },
    { label: "Стол 8", shape: "CIRCLE", x: 360, y: 420, width: 100, height: 100, capacityMin: 2, capacityMax: 4 },
  ];

  for (const t of demoTables) {
    await prisma.restaurantTable.upsert({
      where: {
        tenantId_restaurantId_label: {
          tenantId: tenant.id,
          restaurantId: restaurant.id,
          label: t.label,
        },
      },
      update: {},
      create: {
        tenantId: tenant.id,
        restaurantId: restaurant.id,
        zoneId: zone.id,
        label: t.label,
        shape: t.shape,
        status: "FREE",
        capacityMin: t.capacityMin,
        capacityMax: t.capacityMax,
        x: t.x,
        y: t.y,
        width: t.width,
        height: t.height,
        rotation: 0,
      },
    });
  }
  console.log(`Floor-plan ready: ${demoTables.length} tables in zone "${zone.name}"`);

  console.log("\nSeed complete.");
  console.log(`  Tenant slug:   ${tenant.slug}`);
  console.log(`  Admin email:   ${DEMO_ADMIN_EMAIL}`);
  console.log(`  Admin password: ${DEMO_ADMIN_PASSWORD}`);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
