import {PrismaClient} from '@prisma/client';

/**
 * Jest global teardown: removes every row the e2e suites created.
 *
 * Suites namespace their fixtures with stamped emails on @example.test and
 * stamped slugs, but before this teardown nothing ever deleted them, so the
 * shared database grew without bound across runs (271 users / 108 products /
 * 162 orders after one day). Unbounded shared state is a flake vector for any
 * assertion that touches unfiltered lists, so wipe the test domain after each
 * full run. Runs once after ALL suites finish, so parallel suites never see
 * each other's rows disappear mid-flight.
 *
 * The demo seed (emails on demo.brand.local, demo-* slugs) is never touched.
 */
export default async function globalTeardown(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) return;
  const prisma = new PrismaClient({datasources: {db: {url}}});
  const testUsers = `SELECT id FROM users WHERE email LIKE '%@example.test'`;
  const testVendors = `SELECT id FROM vendor_profiles WHERE "userId" IN (${testUsers})`;
  const testProducts = `SELECT id FROM products WHERE "vendorId" IN (${testVendors})`;
  const testOrders = `SELECT id FROM orders WHERE "buyerId" IN (${testUsers})`;
  try {
    // FK-safe order: dependents before the rows they reference.
    await prisma.$executeRawUnsafe(`DELETE FROM reviews WHERE "authorId" IN (${testUsers}) OR "productId" IN (${testProducts})`);
    await prisma.$executeRawUnsafe(`DELETE FROM escrow_payments WHERE "orderId" IN (${testOrders})`);
    await prisma.$executeRawUnsafe(`DELETE FROM order_items WHERE "orderId" IN (${testOrders})`);
    await prisma.$executeRawUnsafe(`DELETE FROM audit_logs WHERE "actorId" IN (${testUsers})`);
    await prisma.$executeRawUnsafe(`DELETE FROM orders WHERE "buyerId" IN (${testUsers})`);
    await prisma.$executeRawUnsafe(`DELETE FROM product_images WHERE "productId" IN (${testProducts})`);
    await prisma.$executeRawUnsafe(`DELETE FROM products WHERE "vendorId" IN (${testVendors})`);
    await prisma.$executeRawUnsafe(`DELETE FROM categories WHERE slug ~ '-1[0-9]{12}$'`);
    await prisma.$executeRawUnsafe(`DELETE FROM vendor_profiles WHERE "userId" IN (${testUsers})`);
    await prisma.$executeRawUnsafe(`DELETE FROM users WHERE email LIKE '%@example.test'`);
  } finally {
    await prisma.$disconnect();
  }
}
