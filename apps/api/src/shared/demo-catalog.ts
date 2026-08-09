import { Prisma, TableShape } from "@prisma/client";

type SeedTx = Prisma.TransactionClient;

type CuisineSeed = {
  name: string;
  slug: string;
};

type TableSeed = {
  label: string;
  shape: TableShape;
  x: number;
  y: number;
  width: number;
  height: number;
  capacityMin: number;
  capacityMax: number;
};

type RestaurantSeed = {
  name: string;
  slug: string;
  description: string;
  phone: string;
  address: string;
  district: string;
  averageCheck: number;
  cuisineSlugs: string[];
  imageUrl: string;
  zoneName: string;
  zoneColor: string;
  isVip?: boolean;
  isTerrace?: boolean;
  tables: TableSeed[];
};

export const CUISINE_SEEDS: CuisineSeed[] = [
  { slug: "uzbek", name: "Узбекская" },
  { slug: "italian", name: "Итальянская" },
  { slug: "japanese", name: "Японская и суши" },
  { slug: "caucasian", name: "Кавказская" },
  { slug: "pan-asian", name: "Паназиатская" },
  { slug: "brunch", name: "Кофейня и бранч" }
];

const restaurantInteriorImages = [
  "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1559329007-40df8a9345d8?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1544148103-0773bf10d330?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1521017432531-fbd92d768814?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1525610553991-2bede1a236e2?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1592861956120-e524fc739696?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1533777324565-a040eb52fac1?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1560624052-449f5ddf0c31?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1498654896293-37aacf113fd9?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1578474846511-04ba529f0b88?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1564759224907-65b945ff0e84?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1508424757105-b6d5ad9329d0?auto=format&fit=crop&w=1400&q=80",
  "https://images.unsplash.com/photo-1587899897387-091ebd01a6b2?auto=format&fit=crop&w=1400&q=80"
];

function createTables(seed: number, count: number): TableSeed[] {
  const shapes: TableShape[] = ["RECTANGLE", "RECTANGLE", "CIRCLE", "OVAL"];
  const positions = [
    { x: 72, y: 72, width: 112, height: 88 },
    { x: 248, y: 72, width: 112, height: 88 },
    { x: 424, y: 84, width: 92, height: 92 },
    { x: 80, y: 232, width: 136, height: 96 },
    { x: 280, y: 232, width: 136, height: 96 },
    { x: 480, y: 244, width: 120, height: 84 },
    { x: 92, y: 396, width: 176, height: 108 },
    { x: 360, y: 408, width: 108, height: 108 }
  ];

  return positions.slice(0, count).map((position, index) => {
    const capacityMax = index < 2 ? 4 : index < 5 ? 6 : index === 5 ? 8 : 10;
    return {
      label: `Стол ${index + 1}`,
      shape: shapes[(seed + index) % shapes.length],
      capacityMin: capacityMax <= 4 ? 2 : 4,
      capacityMax,
      x: position.x + (seed % 3) * 8,
      y: position.y + (seed % 2) * 10,
      width: position.width,
      height: position.height
    };
  });
}

export const RESTAURANT_SEEDS: RestaurantSeed[] = [
  {
    name: "Nivaa Terrace",
    slug: "demo-restaurant",
    description: "Тёплая терраса с современной узбекской кухней и видом на вечерний Юнусабад.",
    phone: "+998901234567",
    address: "Amir Temur Street 1",
    district: "Юнусабад",
    averageCheck: 180000,
    cuisineSlugs: ["uzbek"],
    imageUrl: restaurantInteriorImages[0],
    zoneName: "Основной зал",
    zoneColor: "#b58a4a",
    isTerrace: true,
    tables: createTables(0, 8)
  },
  {
    name: "Osh Markazi Loft",
    slug: "osh-markazi-loft",
    description: "Городская чайхана с открытой кухней, где плов подают в спокойном современном интерьере.",
    phone: "+998901112233",
    address: "Buyuk Ipak Yoli 18",
    district: "Мирзо-Улугбек",
    averageCheck: 95000,
    cuisineSlugs: ["uzbek"],
    imageUrl: restaurantInteriorImages[1],
    zoneName: "Чайхана",
    zoneColor: "#c18b4d",
    tables: createTables(1, 7)
  },
  {
    name: "Samarqand Supper Club",
    slug: "samarqand-supper-club",
    description: "Камерный ресторан для больших семейных ужинов с акцентом на самаркандские рецепты.",
    phone: "+998901112244",
    address: "Shota Rustaveli 23",
    district: "Яккасарай",
    averageCheck: 220000,
    cuisineSlugs: ["uzbek"],
    imageUrl: restaurantInteriorImages[2],
    zoneName: "Гостевой зал",
    zoneColor: "#a86b42",
    tables: createTables(2, 6)
  },
  {
    name: "Luna Italiana",
    slug: "luna-italiana",
    description: "Светлый итальянский зал с пастой ручной работы и винной картой для неспешных вечеров.",
    phone: "+998901112255",
    address: "Taras Shevchenko 30",
    district: "Мирабад",
    averageCheck: 260000,
    cuisineSlugs: ["italian"],
    imageUrl: restaurantInteriorImages[3],
    zoneName: "Sala",
    zoneColor: "#b8a45c",
    tables: createTables(3, 7)
  },
  {
    name: "Casa di Oliva",
    slug: "casa-di-oliva",
    description: "Небольшая траттория с печью, оливковым деревом в центре и дружелюбной вечерней посадкой.",
    phone: "+998901112266",
    address: "Afrosiyob 12",
    district: "Мирабад",
    averageCheck: 190000,
    cuisineSlugs: ["italian"],
    imageUrl: restaurantInteriorImages[4],
    zoneName: "Основной зал",
    zoneColor: "#9f8f52",
    tables: createTables(4, 6)
  },
  {
    name: "Forno Centrale",
    slug: "forno-centrale",
    description: "Пиццерия в деловом центре с быстрым сервисом днём и мягким светом к ужину.",
    phone: "+998901112277",
    address: "Mustaqillik Avenue 77",
    district: "Мирзо-Улугбек",
    averageCheck: 140000,
    cuisineSlugs: ["italian"],
    imageUrl: restaurantInteriorImages[5],
    zoneName: "Печь",
    zoneColor: "#bf6f44",
    tables: createTables(5, 5)
  },
  {
    name: "Sakura Room",
    slug: "sakura-room",
    description: "Минималистичный sushi bar с тихими кабинками и аккуратной подачей omakase-сетов.",
    phone: "+998901112288",
    address: "Navoi Avenue 44",
    district: "Шайхантахур",
    averageCheck: 320000,
    cuisineSlugs: ["japanese"],
    imageUrl: restaurantInteriorImages[6],
    zoneName: "Sushi counter",
    zoneColor: "#8c6f57",
    isVip: true,
    tables: createTables(6, 8)
  },
  {
    name: "Tokyo Nori",
    slug: "tokyo-nori",
    description: "Живой японский ресторан с роллами, раменом и посадкой у длинного общего стола.",
    phone: "+998901112299",
    address: "Bunyodkor Avenue 8",
    district: "Чиланзар",
    averageCheck: 170000,
    cuisineSlugs: ["japanese", "pan-asian"],
    imageUrl: restaurantInteriorImages[7],
    zoneName: "Главный зал",
    zoneColor: "#7f8c69",
    tables: createTables(7, 6)
  },
  {
    name: "Kumo Izakaya",
    slug: "kumo-izakaya",
    description: "Вечерняя izakaya с компактными столами, саке и блюдами, которыми удобно делиться.",
    phone: "+998901112300",
    address: "Oybek 16",
    district: "Мирабад",
    averageCheck: 240000,
    cuisineSlugs: ["japanese"],
    imageUrl: restaurantInteriorImages[8],
    zoneName: "Izakaya",
    zoneColor: "#93635d",
    tables: createTables(8, 7)
  },
  {
    name: "Tbilisi Yard",
    slug: "tbilisi-yard",
    description: "Кавказский дворик с хачапури из печи, большими столами и шумными пятничными ужинами.",
    phone: "+998901112311",
    address: "Abdulla Qahhor 19",
    district: "Яккасарай",
    averageCheck: 210000,
    cuisineSlugs: ["caucasian"],
    imageUrl: restaurantInteriorImages[9],
    zoneName: "Дворик",
    zoneColor: "#b37a4b",
    isTerrace: true,
    tables: createTables(9, 8)
  },
  {
    name: "Qafqaz Table",
    slug: "qafqaz-table",
    description: "Сдержанный зал для мяса на углях, свежей зелени и длинных застолий в центре города.",
    phone: "+998901112322",
    address: "Nukus 41",
    district: "Мирабад",
    averageCheck: 280000,
    cuisineSlugs: ["caucasian"],
    imageUrl: restaurantInteriorImages[10],
    zoneName: "Мангал",
    zoneColor: "#9e6244",
    tables: createTables(10, 6)
  },
  {
    name: "Dolon Grill",
    slug: "dolon-grill",
    description: "Демократичный гриль-ресторан у парка с быстрыми обедами и просторной вечерней посадкой.",
    phone: "+998901112333",
    address: "Furqat 5",
    district: "Шайхантахур",
    averageCheck: 120000,
    cuisineSlugs: ["caucasian"],
    imageUrl: restaurantInteriorImages[11],
    zoneName: "Гриль-зал",
    zoneColor: "#a46e3f",
    tables: createTables(11, 5)
  },
  {
    name: "Lotus Pan-Asian",
    slug: "lotus-pan-asian",
    description: "Паназиатский ресторан с мягким светом, вок-станцией и отдельными столами для компаний.",
    phone: "+998901112344",
    address: "Sailgoh 9",
    district: "Юнусабад",
    averageCheck: 300000,
    cuisineSlugs: ["pan-asian"],
    imageUrl: restaurantInteriorImages[12],
    zoneName: "Lotus hall",
    zoneColor: "#758764",
    tables: createTables(12, 8)
  },
  {
    name: "Bangkok Lane",
    slug: "bangkok-lane",
    description: "Яркое место для тайских карри, лапши и быстрых встреч после работы.",
    phone: "+998901112355",
    address: "Shahrisabz 31",
    district: "Яшнобод",
    averageCheck: 160000,
    cuisineSlugs: ["pan-asian"],
    imageUrl: restaurantInteriorImages[13],
    zoneName: "Lane",
    zoneColor: "#c0894f",
    tables: createTables(13, 6)
  },
  {
    name: "Seoul Garden",
    slug: "seoul-garden",
    description: "Корейский barbecue-стол в современной подаче, где гостям комфортно готовить вместе.",
    phone: "+998901112366",
    address: "Yangi Sergeli 14",
    district: "Сергели",
    averageCheck: 230000,
    cuisineSlugs: ["pan-asian"],
    imageUrl: restaurantInteriorImages[14],
    zoneName: "Garden",
    zoneColor: "#7b8b6a",
    tables: createTables(14, 7)
  },
  {
    name: "Morning Society",
    slug: "morning-society",
    description: "Бранч-кафе с высокой барной стойкой, завтраками весь день и спокойными рабочими столами.",
    phone: "+998901112377",
    address: "Kichik Beshyogoch 2",
    district: "Яккасарай",
    averageCheck: 85000,
    cuisineSlugs: ["brunch"],
    imageUrl: restaurantInteriorImages[15],
    zoneName: "Cafe",
    zoneColor: "#bda867",
    tables: createTables(15, 6)
  },
  {
    name: "Bean & Bloom",
    slug: "bean-and-bloom",
    description: "Уютная кофейня с фильтр-кофе, витриной десертов и несколькими тихими столиками у окна.",
    phone: "+998901112388",
    address: "Labzak 10",
    district: "Шайхантахур",
    averageCheck: 65000,
    cuisineSlugs: ["brunch"],
    imageUrl: restaurantInteriorImages[16],
    zoneName: "Coffee room",
    zoneColor: "#aa8a5f",
    tables: createTables(16, 5)
  },
  {
    name: "Sunday Brunch Club",
    slug: "sunday-brunch-club",
    description: "Солнечное место для поздних завтраков, сырников и встреч без спешки.",
    phone: "+998901112399",
    address: "Parkent 64",
    district: "Мирзо-Улугбек",
    averageCheck: 90000,
    cuisineSlugs: ["brunch"],
    imageUrl: restaurantInteriorImages[17],
    zoneName: "Brunch hall",
    zoneColor: "#c0a25f",
    tables: createTables(17, 6)
  }
];

function priceSegment(averageCheck: number) {
  if (averageCheck < 100000) return "$";
  if (averageCheck < 250000) return "$$";
  return "$$$";
}

export async function seedRestaurantCatalog(tx: SeedTx, tenantId: string) {
  const cuisineBySlug = new Map<string, string>();

  for (const cuisine of CUISINE_SEEDS) {
    const savedCuisine = await tx.cuisine.upsert({
      where: { slug: cuisine.slug },
      update: { name: cuisine.name },
      create: cuisine
    });
    cuisineBySlug.set(savedCuisine.slug, savedCuisine.id);
  }

  for (const item of RESTAURANT_SEEDS) {
    const restaurant = await tx.restaurant.upsert({
      where: {
        tenantId_slug: { tenantId, slug: item.slug }
      },
      update: {
        name: item.name,
        status: "ACTIVE",
        description: item.description,
        phone: item.phone,
        address: item.address,
        district: item.district,
        city: "Tashkent",
        country: "UZ",
        averageCheck: item.averageCheck,
        depositEnabled: false,
        settings: {
          imageUrl: item.imageUrl,
          priceSegment: priceSegment(item.averageCheck)
        }
      },
      create: {
        tenantId,
        name: item.name,
        slug: item.slug,
        status: "ACTIVE",
        description: item.description,
        phone: item.phone,
        address: item.address,
        district: item.district,
        city: "Tashkent",
        country: "UZ",
        averageCheck: item.averageCheck,
        depositEnabled: false,
        settings: {
          imageUrl: item.imageUrl,
          priceSegment: priceSegment(item.averageCheck)
        }
      }
    });

    for (const cuisineSlug of item.cuisineSlugs) {
      const cuisineId = cuisineBySlug.get(cuisineSlug);
      if (!cuisineId) {
        throw new Error(`Missing cuisine seed: ${cuisineSlug}`);
      }

      await tx.restaurantCuisine.upsert({
        where: {
          restaurantId_cuisineId: {
            restaurantId: restaurant.id,
            cuisineId
          }
        },
        update: {},
        create: {
          restaurantId: restaurant.id,
          cuisineId
        }
      });
    }

    const existingFloor = await tx.floor.findFirst({
      where: { tenantId, restaurantId: restaurant.id, name: item.zoneName }
    });
    const floor = existingFloor
      ? await tx.floor.update({
          where: { id: existingFloor.id },
          data: { sortOrder: 1 }
        })
      : await tx.floor.create({
          data: {
            tenantId,
            restaurantId: restaurant.id,
            name: item.zoneName,
            sortOrder: 1
          }
        });

    const existingHall = await tx.hall.findFirst({
      where: { tenantId, restaurantId: restaurant.id, name: item.zoneName }
    });
    const hall = existingHall
      ? await tx.hall.update({
          where: { id: existingHall.id },
          data: { floorId: floor.id, sortOrder: 1 }
        })
      : await tx.hall.create({
          data: {
            tenantId,
            restaurantId: restaurant.id,
            floorId: floor.id,
            name: item.zoneName,
            sortOrder: 1
          }
        });

    const existingZone = await tx.zone.findFirst({
      where: { tenantId, restaurantId: restaurant.id, name: item.zoneName }
    });
    const zone = existingZone
      ? await tx.zone.update({
          where: { id: existingZone.id },
          data: {
            hallId: hall.id,
            isVip: item.isVip ?? false,
            isTerrace: item.isTerrace ?? false,
            color: item.zoneColor
          }
        })
      : await tx.zone.create({
          data: {
            tenantId,
            restaurantId: restaurant.id,
            hallId: hall.id,
            name: item.zoneName,
            isVip: item.isVip ?? false,
            isTerrace: item.isTerrace ?? false,
            color: item.zoneColor
          }
        });

    for (const table of item.tables) {
      await tx.restaurantTable.upsert({
        where: {
          tenantId_restaurantId_label: {
            tenantId,
            restaurantId: restaurant.id,
            label: table.label
          }
        },
        update: {
          zoneId: zone.id,
          shape: table.shape,
          status: "FREE",
          capacityMin: table.capacityMin,
          capacityMax: table.capacityMax,
          x: table.x,
          y: table.y,
          width: table.width,
          height: table.height,
          rotation: 0
        },
        create: {
          tenantId,
          restaurantId: restaurant.id,
          zoneId: zone.id,
          label: table.label,
          shape: table.shape,
          status: "FREE",
          capacityMin: table.capacityMin,
          capacityMax: table.capacityMax,
          x: table.x,
          y: table.y,
          width: table.width,
          height: table.height,
          rotation: 0
        }
      });
    }
  }

  return {
    cuisineCount: CUISINE_SEEDS.length,
    restaurantCount: RESTAURANT_SEEDS.length,
    tableCount: RESTAURANT_SEEDS.reduce((count, item) => count + item.tables.length, 0)
  };
}
