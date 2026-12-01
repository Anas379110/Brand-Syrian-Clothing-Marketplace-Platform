import {INestApplication, ValidationPipe} from '@nestjs/common';
import {Test} from '@nestjs/testing';
import {AppModule} from '../../src/app.module';
import {PrismaService} from '../../src/prisma/prisma.service';

// End-to-end auth flow against a real PostgreSQL (disposable local instance).
// Requires DATABASE_URL; the suite reports as failed, not skipped, without it.
describe('auth flow (e2e)', () => {
  let app: INestApplication;
  let base: string;
  let prisma: PrismaService;
  const email = `buyer-${Date.now()}@example.test`;

  beforeAll(async () => {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL is required for the auth e2e suite');
    }
    process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'e2e-test-secret';
    const moduleRef = await Test.createTestingModule({imports: [AppModule]}).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({whitelist: true, forbidNonWhitelisted: true, transform: true}));
    await app.init();
    const server = await app.listen(0, '127.0.0.1');
    const address = server.address();
    if (typeof address === 'string' || !address) throw new Error('no bound address');
    base = `http://127.0.0.1:${address.port}/api/v1`;
    prisma = app.get(PrismaService);
  }, 30_000);

  afterAll(async () => {
    await app?.close();
  });

  it('health stays public', async () => {
    const res = await fetch(`${base}/health`);
    expect(res.status).toBe(200);
  });

  it('rejects registration with a short password', async () => {
    const res = await fetch(`${base}/auth/register`, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({email, password: 'short', displayName: 'Demo Buyer'}),
    });
    expect(res.status).toBe(400);
  });

  it('registers a buyer and returns a token', async () => {
    const res = await fetch(`${base}/auth/register`, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({email, password: 'correct-horse-9', displayName: 'Demo Buyer'}),
    });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.user.role).toBe('BUYER');
    expect(body.user.email).toBe(email);
    expect(typeof body.token).toBe('string');
    expect(body.user.passwordHash).toBeUndefined();
  });

  it('rejects a duplicate email with 409', async () => {
    const res = await fetch(`${base}/auth/register`, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({email: email.toUpperCase(), password: 'correct-horse-9', displayName: 'Dupe'}),
    });
    expect(res.status).toBe(409);
  });

  it('rejects a wrong password with 401 and a generic message', async () => {
    const res = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({email, password: 'wrong-password-1'}),
    });
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.message).toBe('invalid email or password');
  });

  it('logs in and reads /auth/me with the token', async () => {
    const login = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({email, password: 'correct-horse-9'}),
    });
    expect(login.status).toBe(200);
    const {token} = await login.json();
    const me = await fetch(`${base}/auth/me`, {headers: {authorization: `Bearer ${token}`}});
    expect(me.status).toBe(200);
    const body = await me.json();
    expect(body.email).toBe(email);
  });

  it('rejects /auth/me without a token', async () => {
    const res = await fetch(`${base}/auth/me`);
    expect(res.status).toBe(401);
  });

  it('rejects a forged token', async () => {
    const res = await fetch(`${base}/auth/me`, {headers: {authorization: 'Bearer not-a-token'}});
    expect(res.status).toBe(401);
  });

  it('records audit entries for register and login', async () => {
    const user = await prisma.user.findUniqueOrThrow({where: {email}});
    const logs = await prisma.auditLog.findMany({where: {actorId: user.id}});
    const actions = logs.map((l) => l.action).sort();
    expect(actions).toEqual(['auth.login', 'auth.register']);
  });
});
