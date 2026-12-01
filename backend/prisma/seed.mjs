// Sample seed: fictional data only. Payments are simulated; no real credentials exist.
// Never point this at a real database or publish the admin credentials.
import {PrismaClient} from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? 'admin@brand.local';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD;
if (!ADMIN_PASSWORD) {
  console.error('SEED_ADMIN_PASSWORD is required (stored only where the operator keeps it; never published).');
  process.exit(1);
}
const DEMO_PASSWORD = 'Brand1234!'; // buyer/vendor preview accounts, shown on the login page

const run = async () => {
  const [adminHash, demoHash] = await Promise.all([bcrypt.hash(ADMIN_PASSWORD, 10), bcrypt.hash(DEMO_PASSWORD, 10)]);

  const admin = await prisma.user.upsert({
    where: {email: ADMIN_EMAIL},
    update: {},
    create: {email: ADMIN_EMAIL, passwordHash: adminHash, displayName: 'مشرف المنصة', role: 'ADMIN'},
  });

  const mkVendor = async (email, name, storeName, slug, bio, status = 'APPROVED') => {
    const user = await prisma.user.upsert({
      where: {email},
      update: {},
      create: {email, passwordHash: demoHash, displayName: name, role: 'VENDOR'},
    });
    return prisma.vendorProfile.upsert({
      where: {userId: user.id},
      update: {},
      create: {userId: user.id, storeName, slug, bio, status},
    });
  };

  const vendorA = await mkVendor(
    'vendor-sham@brand.local', 'أبو محمد', 'أزياء الشام', 'azya-alsham',
    'أقمشة وملابس رجالية ونسائية بجودة عالية',
  );
  const vendorB = await mkVendor(
    'vendor-sharq@brand.local', 'أم سارة', 'لمسة الشرق', 'lamsat-alsharq',
    'فساتين وأحذية بتصاميم شرقية عصرية',
  );

  // A fictional pending application so the admin approvals screen has content.
  await mkVendor(
    'vendor-haleb@brand.local', 'أبو خليل', 'ورشة حلب', 'wrshat-haleb',
    'ورشة خياطة وتفصيل حلبية', 'PENDING',
  );

  const buyer = await prisma.user.upsert({
    where: {email: 'buyer@brand.local'},
    update: {},
    create: {email: 'buyer@brand.local', passwordHash: demoHash, displayName: 'ليث الحموي', role: 'BUYER'},
  });

  const mkCat = (slug, nameAr, nameEn) =>
    prisma.category.upsert({where: {slug}, update: {}, create: {slug, nameAr, nameEn}});
  const shirts = await mkCat('shirts', 'قمصان', 'Shirts');
  const dresses = await mkCat('dresses', 'فساتين', 'Dresses');
  const shoes = await mkCat('shoes', 'أحذية', 'Shoes');
  const accessories = await mkCat('accessories', 'إكسسوارات', 'Accessories');
  await mkCat('sportswear', 'ملابس رياضية', 'Sportswear');

  const products = [
    [vendorA, shirts, 'cotton-shirt', 'قميص قطني كلاسيكي', 'Classic Cotton Shirt', 145_000, 25],
    [vendorA, shirts, 'linen-shirt', 'قميص كتان صيفي', 'Summer Linen Shirt', 180_000, 18],
    [vendorA, accessories, 'leather-belt', 'حزام جلد طبيعي', 'Genuine Leather Belt', 95_000, 40],
    [vendorB, dresses, 'evening-dress', 'فستان سهرة مطرز', 'Embroidered Evening Dress', 520_000, 7],
    [vendorB, dresses, 'casual-dress', 'فستان يومي مريح', 'Casual Day Dress', 260_000, 12],
    [vendorB, shoes, 'leather-shoes', 'حذاء جلدي رسمي', 'Formal Leather Shoes', 340_000, 15],
    [vendorB, shoes, 'sneakers', 'حذاء رياضي خفيف', 'Light Sneakers', 210_000, 30],
    [vendorA, accessories, 'silk-scarf', 'وشاح حرير', 'Silk Scarf', 75_000, 50],
  ];

  const created = [];
  for (const [vendor, category, slug, titleAr, titleEn, priceCents, stock] of products) {
    const product = await prisma.product.upsert({
      where: {slug},
      update: {},
      create: {
        vendorId: vendor.id, categoryId: category.id, slug, titleAr, titleEn,
        descAr: 'خامة ممتازة وخياطة متقنة من متاجر محلية',
        descEn: 'Quality fabric and neat stitching from local stores',
        priceCents, stock, status: 'ACTIVE',
      },
    });
    created.push(product);
  }

  // A fictional delivered order with released escrow, plus a held one.
  const orderSeeds = [
    {items: [[created[0], 1], [created[2], 1]], status: 'DELIVERED', escrow: 'RELEASED', ref: 'SIM-DEMO-RELEASED'},
    {items: [[created[3], 1]], status: 'SHIPPED', escrow: 'HELD', ref: 'SIM-DEMO-HELD'},
    // A fictional disputed order with held escrow for the admin disputes screen.
    {items: [[created[4], 1]], status: 'DISPUTED', escrow: 'HELD', ref: 'SIM-DEMO-DISPUTED'},
  ];
  for (const seed of orderSeeds) {
    const exists = await prisma.escrowPayment.findUnique({where: {providerRef: seed.ref}});
    if (exists) continue;
    const total = seed.items.reduce((sum, [p, q]) => sum + p.priceCents * q, 0);
    await prisma.order.create({
      data: {
        buyerId: buyer.id, status: seed.status, totalCents: total, currency: 'SYP',
        addressJson: {fullName: 'ليث الحموي', city: 'دمشق', street: 'شارع الحمراء 12', phone: '+963000000000'},
        items: {create: seed.items.map(([p, q]) => ({productId: p.id, vendorId: p.vendorId, quantity: q, unitPriceCents: p.priceCents}))},
        payment: {create: {method: 'SHAM_CASH_SIM', status: seed.escrow, amountCents: total, providerRef: seed.ref, resolvedAt: seed.escrow === 'RELEASED' ? new Date() : null}},
      },
    });
  }

  const reviewExists = await prisma.review.findFirst({where: {productId: created[0].id, authorId: buyer.id}});
  if (!reviewExists) {
    await prisma.review.create({
      data: {productId: created[0].id, authorId: buyer.id, rating: 5, body: 'جودة القماش ممتازة والمقاس مضبوط'},
    });
  }

  const counts = await Promise.all([
    prisma.user.count(), prisma.vendorProfile.count(), prisma.category.count(),
    prisma.product.count(), prisma.order.count(), prisma.review.count(),
  ]);
  console.log(`seed complete: ${counts[0]} users, ${counts[1]} vendors, ${counts[2]} categories, ${counts[3]} products, ${counts[4]} orders, ${counts[5]} reviews (all fictional)`);
  console.log(`admin id: ${admin.id} (credentials not printed)`);
};

run().finally(() => prisma.$disconnect());
