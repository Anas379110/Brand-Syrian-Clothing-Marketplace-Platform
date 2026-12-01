import {INestApplication, ValidationPipe} from '@nestjs/common';
import {Test} from '@nestjs/testing';
import {Role} from '@prisma/client';
import * as bcrypt from 'bcrypt';
import {AppModule} from '../../src/app.module';
import {PrismaService} from '../../src/prisma/prisma.service';

describe('reviews (e2e)', () => {
  let app: INestApplication;
  let base: string;
  let prisma: PrismaService;
  const stamp = Date.now();
  const password = 'correct-horse-9';
  const buyerEmail = `rev-buyer-${stamp}@example.test`;
  let buyerToken = '';
  let slug = '';

  const post = (path: string, body: unknown, token?: string) =>
    fetch(`${base}${path}`, {
      method: 'POST',
      headers: {'content-type': 'application/json', ...(token ? {authorization: `Bearer ${token}`} : {})},
      body: JSON.stringify(body),
    });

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
    const buyer = await prisma.user.create({data: {email: buyerEmail, passwordHash: hash, displayName: 'Rev Buyer', role: Role.BUYER}});
    const vendorUser = await prisma.user.create({
      data: {email: `rev-vendor-${stamp}@example.test`, passwordHash: hash, displayName: 'Rev Vendor', role: Role.VENDOR},
    });
    const vendor = await prisma.vendorProfile.create({
      data: {userId: vendorUser.id, storeName: 'Review Store', slug: `rev-store-${stamp}`, status: 'APPROVED'},
    });
    const category = await prisma.category.create({data: {slug: `rev-cat-${stamp}`, nameAr: 'فئة', nameEn: 'Cat'}});
    const product = await prisma.product.create({
      data: {
        vendorId: vendor.id, categoryId: category.id, slug: `rev-product-${stamp}`,
        titleAr: 'منتج', titleEn: 'Reviewed Product', descAr: '', descEn: '', priceCents: 100, stock: 5, status: 'ACTIVE',
      },
    });
    slug = product.slug;
    void buyer;
    buyerToken = (await (await post('/auth/login', {email: buyerEmail, password})).json()).token;
  }, 30_000);

  afterAll(async () => {
    await app?.close();
  });

  it('rejects rating outside 1..5 with 400', async () => {
    const res = await post(`/products/${slug}/reviews`, {rating: 6, body: 'too high'}, buyerToken);
    expect(res.status).toBe(400);
  });

  it('creates a review and reports the running summary', async () => {
    const res = await post(`/products/${slug}/reviews`, {rating: 5, body: 'ممتاز, منتج تجريبي رائع'}, buyerToken);
    expect(res.status).toBe(201);
    const list = await (await fetch(`${base}/products/${slug}/reviews`)).json();
    expect(list.summary).toEqual({average: 5, count: 1});
    expect(list.reviews[0].author.displayName).toBe('Rev Buyer');
  });

  it('second review by the same buyer is 409', async () => {
    const res = await post(`/products/${slug}/reviews`, {rating: 4, body: 'again'}, buyerToken);
    expect(res.status).toBe(409);
  });

  it('reviewing a hidden product is 404', async () => {
    const res = await post(`/products/no-such-product/reviews`, {rating: 4, body: 'ghost'}, buyerToken);
    expect(res.status).toBe(404);
  });
});
