import {INestApplication, ValidationPipe} from '@nestjs/common';
import {Test} from '@nestjs/testing';
import {Role} from '@prisma/client';
import * as bcrypt from 'bcrypt';
import {AppModule} from '../../src/app.module';
import {PrismaService} from '../../src/prisma/prisma.service';

describe('orders + simulated escrow (e2e)', () => {
  let app: INestApplication;
  let base: string;
  let prisma: PrismaService;
  const stamp = Date.now();
  const password = 'correct-horse-9';
  const buyerEmail = `ord-buyer-${stamp}@example.test`;
  const vendorEmail = `ord-vendor-${stamp}@example.test`;
  const adminEmail = `ord-admin-${stamp}@example.test`;
  let buyerToken = '';
  let vendorToken = '';
  let adminToken = '';
  let productA = {id: '', price: 0};
  let productB = {id: '', price: 0};

  const post = (path: string, body: unknown, token?: string) =>
    fetch(`${base}${path}`, {
      method: 'POST',
      headers: {'content-type': 'application/json', ...(token ? {authorization: `Bearer ${token}`} : {})},
      body: JSON.stringify(body),
    });

  const address = {fullName: 'مشتري تجريبي', city: 'دمشق', street: 'شارع تجريبي 1', phone: '+963000000000'};

  const placeOrder = (items: {productId: string; quantity: number}[], token = buyerToken) =>
    post('/orders', {items, paymentMethod: 'SHAM_CASH_SIM', address}, token);

  const mustPlace = async (items: {productId: string; quantity: number}[]) => {
    const res = await placeOrder(items);
    expect(res.status).toBe(201);
    return res.json();
  };

  const stockOf = (id: string) =>
    prisma.product.findUniqueOrThrow({where: {id}}).then((p) => p.stock);

  beforeAll(async () => {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
    process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'e2e-test-secret';
    const moduleRef = await Test.createTestingModule({imports: [AppModule]}).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({whitelist: true, forbidNonWhitelisted: true, transform: true}));
    await app.init();
    const server = await app.listen(0, '127.0.0.1');
    const addr = server.address();
    if (typeof addr === 'string' || !addr) throw new Error('no bound address');
    base = `http://127.0.0.1:${addr.port}/api/v1`;
    prisma = app.get(PrismaService);
    const hash = await bcrypt.hash(password, 10);
    const buyer = await prisma.user.create({data: {email: buyerEmail, passwordHash: hash, displayName: 'Buyer', role: Role.BUYER}});
    const vendorUser = await prisma.user.create({data: {email: vendorEmail, passwordHash: hash, displayName: 'Vendor', role: Role.VENDOR}});
    await prisma.user.create({data: {email: adminEmail, passwordHash: hash, displayName: 'Admin', role: Role.ADMIN}});
    const vendor = await prisma.vendorProfile.create({
      data: {userId: vendorUser.id, storeName: 'Order Store', slug: `order-store-${stamp}`, status: 'APPROVED'},
    });
    const category = await prisma.category.create({data: {slug: `ord-cat-${stamp}`, nameAr: 'فئة', nameEn: 'Category'}});
    const mk = (n: number, price: number, stock: number) =>
      prisma.product.create({
        data: {
          vendorId: vendor.id, categoryId: category.id, slug: `ord-p${n}-${stamp}`,
          titleAr: `منتج ${n}`, titleEn: `Product ${n}`, descAr: '', descEn: '',
          priceCents: price, stock, status: 'ACTIVE',
        },
      });
    const pa = await mk(1, 100_000, 50);
    const pb = await mk(2, 50_000, 2);
    productA = {id: pa.id, price: 100_000};
    productB = {id: pb.id, price: 50_000};
    void buyer;
    buyerToken = (await (await post('/auth/login', {email: buyerEmail, password})).json()).token;
    vendorToken = (await (await post('/auth/login', {email: vendorEmail, password})).json()).token;
    adminToken = (await (await post('/auth/login', {email: adminEmail, password})).json()).token;
  }, 30_000);

  afterAll(async () => {
    await app?.close();
  });

  it('requires auth', async () => {
    const res = await post('/orders', {items: [{productId: productA.id, quantity: 1}], paymentMethod: 'COD_SIM', address});
    expect(res.status).toBe(401);
  });

  it('places an order: server-side total, stock decremented, escrow HELD', async () => {
    const beforeA = await stockOf(productA.id);
    const order = await mustPlace([{productId: productA.id, quantity: 2}, {productId: productB.id, quantity: 1}]);
    expect(order.status).toBe('PENDING');
    expect(order.totalCents).toBe(2 * productA.price + productB.price);
    expect(order.payment.status).toBe('HELD');
    expect(order.payment.providerRef).toMatch(/^SIM-/);
    expect(order.payment.amountCents).toBe(order.totalCents);
    expect(order.items).toHaveLength(2);
    expect(await stockOf(productA.id)).toBe(beforeA - 2);
  });

  it('overselling is rejected and no stock is touched', async () => {
    const beforeA = await stockOf(productA.id);
    const beforeB = await stockOf(productB.id);
    const res = await placeOrder([{productId: productB.id, quantity: 99}]);
    expect(res.status).toBe(409);
    expect(await stockOf(productB.id)).toBe(beforeB);
    expect(await stockOf(productA.id)).toBe(beforeA);
  });

  it('rejects a draft product', async () => {
    const vendor = await prisma.vendorProfile.findFirstOrThrow({where: {slug: `order-store-${stamp}`}});
    const category = await prisma.category.findUniqueOrThrow({where: {slug: `ord-cat-${stamp}`}});
    const draft = await prisma.product.create({
      data: {
        vendorId: vendor.id, categoryId: category.id, slug: `ord-draft-${stamp}`,
        titleAr: 'مسودة', titleEn: 'Draft', descAr: '', descEn: '', priceCents: 10, stock: 10, status: 'DRAFT',
      },
    });
    const res = await placeOrder([{productId: draft.id, quantity: 1}]);
    expect(res.status).toBe(409);
  });

  it('buyer cannot read another buyer order (404)', async () => {
    const otherEmail = `ord-other-${stamp}@example.test`;
    await post('/auth/register', {email: otherEmail, password, displayName: 'Other Buyer'});
    const otherToken = (await (await post('/auth/login', {email: otherEmail, password})).json()).token;
    const mine = await (await fetch(`${base}/orders`, {headers: {authorization: `Bearer ${buyerToken}`}})).json();
    const res = await fetch(`${base}/orders/${mine[0].id}`, {headers: {authorization: `Bearer ${otherToken}`}});
    expect(res.status).toBe(404);
  });

  it('cancel while PENDING refunds escrow and restores stock', async () => {
    const beforeA = await stockOf(productA.id);
    const order = await mustPlace([{productId: productA.id, quantity: 1}]);
    const cancel = await post(`/orders/${order.id}/cancel`, {}, buyerToken);
    expect(cancel.status).toBe(201);
    const cancelled = await cancel.json();
    expect(cancelled.status).toBe('CANCELLED');
    expect(cancelled.payment.status).toBe('REFUNDED');
    expect(await stockOf(productA.id)).toBe(beforeA);
  });

  it('confirm-delivery before shipping is rejected', async () => {
    const order = await mustPlace([{productId: productA.id, quantity: 1}]);
    const confirm = await post(`/orders/${order.id}/confirm-delivery`, {}, buyerToken);
    expect(confirm.status).toBe(409);
  });

  it('full lifecycle: confirm -> ship -> deliver releases escrow', async () => {
    const order = await mustPlace([{productId: productA.id, quantity: 1}]);
    expect((await post(`/vendor/orders/${order.id}/confirm`, {}, vendorToken)).status).toBe(201);
    expect((await post(`/vendor/orders/${order.id}/ship`, {}, vendorToken)).status).toBe(201);
    const delivered = await post(`/orders/${order.id}/confirm-delivery`, {}, buyerToken);
    const body = await delivered.json();
    expect(body.status).toBe('DELIVERED');
    expect(body.payment.status).toBe('RELEASED');
    expect(body.payment.resolvedAt).toBeTruthy();
  });

  it('vendor cannot touch an order without their items (404)', async () => {
    const otherEmail = `ord-vendor2-${stamp}@example.test`;
    const hash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({data: {email: otherEmail, passwordHash: hash, displayName: 'V2', role: Role.VENDOR}});
    await prisma.vendorProfile.create({data: {userId: user.id, storeName: 'V2', slug: `v2-${stamp}`, status: 'APPROVED'}});
    const token = (await (await post('/auth/login', {email: otherEmail, password})).json()).token;
    const mine = await (await fetch(`${base}/orders`, {headers: {authorization: `Bearer ${buyerToken}`}})).json();
    const res = await post(`/vendor/orders/${mine[0].id}/confirm`, {}, token);
    expect(res.status).toBe(404);
  });

  it('dispute -> admin refund restores stock and refunds escrow', async () => {
    const before = (await prisma.product.findUniqueOrThrow({where: {id: productB.id}})).stock;
    const order = await mustPlace([{productId: productB.id, quantity: 1}]);
    expect((await post(`/vendor/orders/${order.id}/confirm`, {}, vendorToken)).status).toBe(201);
    expect((await post(`/orders/${order.id}/dispute`, {}, buyerToken)).status).toBe(201);
    const resolved = await post(`/admin/orders/${order.id}/resolve-dispute`, {action: 'refund', note: 'fictional dispute'}, adminToken);
    expect(resolved.status).toBe(201);
    const body = await resolved.json();
    expect(body.status).toBe('REFUNDED');
    expect(body.payment.status).toBe('REFUNDED');
    const b = await prisma.product.findUniqueOrThrow({where: {id: productB.id}});
    expect(b.stock).toBe(before);
  });

  it('dispute -> admin release delivers the order', async () => {
    const order = await mustPlace([{productId: productA.id, quantity: 1}]);
    expect((await post(`/vendor/orders/${order.id}/confirm`, {}, vendorToken)).status).toBe(201);
    expect((await post(`/vendor/orders/${order.id}/ship`, {}, vendorToken)).status).toBe(201);
    await post(`/orders/${order.id}/dispute`, {}, buyerToken);
    const resolved = await post(`/admin/orders/${order.id}/resolve-dispute`, {action: 'release'}, adminToken);
    expect(resolved.status).toBe(201);
    const body = await resolved.json();
    expect(body.status).toBe('DELIVERED');
    expect(body.payment.status).toBe('RELEASED');
  });

  it('non-admin cannot resolve disputes', async () => {
    const mine = await (await fetch(`${base}/orders`, {headers: {authorization: `Bearer ${buyerToken}`}})).json();
    const res = await post(`/admin/orders/${mine[0].id}/resolve-dispute`, {action: 'refund'}, buyerToken);
    expect(res.status).toBe(403);
  });

  it('double-resolve is rejected (escrow already settled)', async () => {
    const order = await mustPlace([{productId: productA.id, quantity: 1}]);
    expect((await post(`/vendor/orders/${order.id}/confirm`, {}, vendorToken)).status).toBe(201);
    expect((await post(`/orders/${order.id}/dispute`, {}, buyerToken)).status).toBe(201);
    await post(`/admin/orders/${order.id}/resolve-dispute`, {action: 'refund'}, adminToken);
    const again = await post(`/admin/orders/${order.id}/resolve-dispute`, {action: 'refund'}, adminToken);
    expect(again.status).toBe(409);
  });

  it('concurrent orders cannot oversell the last unit', async () => {
    const vendor = await prisma.vendorProfile.findFirstOrThrow({where: {slug: `order-store-${stamp}`}});
    const category = await prisma.category.findUniqueOrThrow({where: {slug: `ord-cat-${stamp}`}});
    const race = await prisma.product.create({
      data: {
        vendorId: vendor.id, categoryId: category.id, slug: `ord-race-${stamp}`,
        titleAr: 'قطعة أخيرة', titleEn: 'Last One', descAr: '', descEn: '',
        priceCents: 10_000, stock: 1, status: 'ACTIVE',
      },
    });
    const [r1, r2] = await Promise.all([
      placeOrder([{productId: race.id, quantity: 1}]),
      placeOrder([{productId: race.id, quantity: 1}]),
    ]);
    expect([r1.status, r2.status].sort((a, b) => a - b)).toEqual([201, 409]);
    expect(await stockOf(race.id)).toBe(0);
  });

  it('every transition is audited', async () => {
    const order = await mustPlace([{productId: productA.id, quantity: 1}]);
    expect((await post(`/vendor/orders/${order.id}/confirm`, {}, vendorToken)).status).toBe(201);
    expect((await post(`/orders/${order.id}/cancel`, {}, buyerToken)).status).toBe(409); // not PENDING anymore
    const logs = await prisma.auditLog.findMany({where: {entity: 'order', entityId: order.id}});
    expect(logs.map((l) => l.action).sort()).toEqual(['order.confirm', 'order.create']);
  });
});
