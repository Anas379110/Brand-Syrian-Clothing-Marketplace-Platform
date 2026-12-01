// Demo seed: fictional data only. Every visible record is labeled تجريبية.
// Never point this at a real database or publish the admin credentials.
import {PrismaClient} from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? 'admin@demo.brand.local';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD;
if (!ADMIN_PASSWORD) {
  console.error('SEED_ADMIN_PASSWORD is required (stored only where the operator keeps it; never published).');
  process.exit(1);
}
const DEMO_PASSWORD = 'Demo1234!'; // buyer/vendor demo accounts, shown on the demo login page

const run = async () => {
  const [adminHash, demoHash] = await Promise.all([bcrypt.hash(ADMIN_PASSWORD, 10), bcrypt.hash(DEMO_PASSWORD, 10)]);

  const admin = await prisma.user.upsert({
    where: {email: ADMIN_EMAIL},
    update: {},
    create: {email: ADMIN_EMAIL, passwordHash: adminHash, displayName: 'مشرف تجريبي', role: 'ADMIN'},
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
    'vendor-sham@demo.brand.local', 'بائع تجريبي', 'أزياء الشام تجريبية', 'azya-alsham-demo',
    'متجر تجريبي ببيانات وهمية لعرض المنصة',
  );
  const vendorB = await mkVendor(
    'vendor-sharq@demo.brand.local', 'بائعة تجريبية', 'لمسة الشرق تجريبية', 'lamsat-alsharq-demo',
    'متجر تجريبي ببيانات وهمية لعرض المنصة',
  );

  // A fictional pending application so the admin approvals screen has content.
  await mkVendor(
    'vendor-haleb@demo.brand.local', 'صاحب ورشة تجريبي', 'ورشة حلب تجريبية', 'wrshat-haleb-demo',
    'طلب انضمام تجريبي ببيانات وهمية لعرض شاشة الاعتمادات', 'PENDING',
  );

  const buyer = await prisma.user.upsert({
    where: {email: 'buyer@demo.brand.local'},
    update: {},
    create: {email: 'buyer@demo.brand.local', passwordHash: demoHash, displayName: 'مشتري تجريبي', role: 'BUYER'},
  });

  const mkCat = (slug, nameAr, nameEn) =>
    prisma.category.upsert({where: {slug}, update: {}, create: {slug, nameAr, nameEn}});
  const shirts = await mkCat('shirts-demo', 'قمصان تجريبية', 'Shirts Demo');
  const dresses = await mkCat('dresses-demo', 'فساتين تجريبية', 'Dresses Demo');
  const shoes = await mkCat('shoes-demo', 'أحذية تجريبية', 'Shoes Demo');
  const accessories = await mkCat('accessories-demo', 'إكسسوارات تجريبية', 'Accessories Demo');
  await mkCat('sportswear-demo', 'ملابس رياضية تجريبية', 'Sportswear Demo');

  const products = [
    [vendorA, shirts, 'demo-cotton-shirt', 'قميص قطني كلاسيكي', 'Classic Cotton Shirt', 145_000, 25],
    [vendorA, shirts, 'demo-linen-shirt', 'قميص كتان صيفي', 'Summer Linen Shirt', 180_000, 18],
    [vendorA, accessories, 'demo-leather-belt', 'حزام جلد طبيعي', 'Genuine Leather Belt', 95_000, 40],
    [vendorB, dresses, 'demo-evening-dress', 'فستان سهرة مطرز', 'Embroidered Evening Dress', 520_000, 7],
    [vendorB, dresses, 'demo-casual-dress', 'فستان يومي مريح', 'Casual Day Dress', 260_000, 12],
    [vendorB, shoes, 'demo-leather-shoes', 'حذاء جلدي رسمي', 'Formal Leather Shoes', 340_000, 15],
    [vendorB, shoes, 'demo-sneakers', 'حذاء رياضي خفيف', 'Light Sneakers', 210_000, 30],
    [vendorA, accessories, 'demo-scarf', 'وشاح حرير', 'Silk Scarf', 75_000, 50],
  ];

  const created = [];
  for (const [vendor, category, slug, titleAr, titleEn, priceCents, stock] of products) {
    const product = await prisma.product.upsert({
      where: {slug},
      update: {},
      create: {
        vendorId: vendor.id, categoryId: category.id, slug, titleAr, titleEn,
        descAr: 'وصف تجريبي لمنتج وهمي ضمن بيانات العرض',
        descEn: 'Fictional demo product description',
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
        addressJson: {fullName: 'مشتري تجريبي', city: 'دمشق', street: 'شارع تجريبي 1', phone: '+963000000000'},
        items: {create: seed.items.map(([p, q]) => ({productId: p.id, vendorId: p.vendorId, quantity: q, unitPriceCents: p.priceCents}))},
        payment: {create: {method: 'SHAM_CASH_SIM', status: seed.escrow, amountCents: total, providerRef: seed.ref, resolvedAt: seed.escrow === 'RELEASED' ? new Date() : null}},
      },
    });
  }

  const reviewExists = await prisma.review.findFirst({where: {productId: created[0].id, authorId: buyer.id}});
  if (!reviewExists) {
    await prisma.review.create({
      data: {productId: created[0].id, authorId: buyer.id, rating: 5, body: 'تقييم تجريبي جودة ممتازة بيانات وهمية'},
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
