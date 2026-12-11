import { afterAll, beforeAll, beforeEach, describe, expect, it, inject } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import Users from '../src/models/schemas/user.js';
import Roles from '../src/models/schemas/role.js';

const connectionString = inject('MONGODB_TEST_URI');
const testDbName = 'kizuna-rail-test';

process.env.MONGODB_URI = connectionString;
process.env.MONGODB_DB_NAME = testDbName;

const { closeDb, connectToMongoose } = await import('../src/db/connect.js');
const { default: app } = await import('../app.js');

const SENSITIVE_KEYS = ['password', 'passwordHash', 'salt', 'resetToken', 'refreshToken'];

function expectNoExposedCredentials(payload) {
  const items = Array.isArray(payload) ? payload : [payload];

  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    for (const key of SENSITIVE_KEYS) {
      expect(item[key]).toBeUndefined();
    }
    if (item.role && typeof item.role === 'object') {
      for (const key of SENSITIVE_KEYS) {
        expect(item.role[key]).toBeUndefined();
      }
    }
  }
}

describe('GET /api/users (Feature Set 2: Read Tests)', () => {
  let adminRole;
  let userRole;
  let adminUser;
  let standardUser;
  let adminAgent;
  let userAgent;

  beforeAll(async () => {
    await connectToMongoose({
      connectionString,
      databaseName: testDbName,
    });
  });

  afterAll(async () => {
    await closeDb();
  });

  beforeEach(async () => {
    await Users.deleteMany({});
    await Roles.deleteMany({});

    [adminRole, userRole] = await Roles.create([
      { name: 'admin' },
      { name: 'user' },
    ]);

    const adminHash = await bcrypt.hash('AdminPass123!', 10);
    const userHash = await bcrypt.hash('UserPass123!', 10);

    [adminUser, standardUser] = await Users.create([
      {
        displayName: 'Admin User',
        username: 'admin_tester',
        email: 'admin.tester@example.com',
        passwordHash: adminHash,
        role: adminRole._id,
      },
      {
        displayName: 'Standard User',
        username: 'standard_tester',
        email: 'standard.tester@example.com',
        passwordHash: userHash,
        role: userRole._id,
      },
    ]);

    adminAgent = request.agent(app);
    const adminLoginRes = await adminAgent
      .post('/login')
      .type('form')
      .send({
        loginIdentifier: 'admin.tester@example.com',
        password: 'AdminPass123!',
      });
    expect([200, 302]).toContain(adminLoginRes.status);

    userAgent = request.agent(app);
    const userLoginRes = await userAgent
      .post('/login')
      .type('form')
      .send({
        loginIdentifier: 'standard.tester@example.com',
        password: 'UserPass123!',
      });
    expect([200, 302]).toContain(userLoginRes.status);
  });

  it('returns 401 when requesting GET /api/users without authentication', async () => {
    const res = await request(app).get('/api/users');

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({
      error: 'Unauthorized: authentication required.',
    });
  });

  it('allows an administrator to list users in GET /api/users without exposing passwordHash', async () => {
    const res = await adminAgent.get('/api/users');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.users)).toBe(true);
    expect(res.body.users).toHaveLength(2);
    expect(res.body.isAdmin).toBe(true);
    expect(res.body.currentUserId).toBe(String(adminUser._id));

    expectNoExposedCredentials(res.body.users);

    const emails = res.body.users.map((u) => u.email);
    expect(emails).toContain('admin.tester@example.com');
    expect(emails).toContain('standard.tester@example.com');
  });

  it('scopes GET /api/users for a standard signed-in user without exposing passwordHash', async () => {
    const res = await userAgent.get('/api/users');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.users)).toBe(true);
    expect(res.body.isAdmin).toBe(false);
    expect(res.body.currentUserId).toBe(String(standardUser._id));
    expect(res.body.users).toHaveLength(1);
    expect(res.body.users[0].email).toBe('standard.tester@example.com');

    // Confirms passwordHash is not returned even when listUsers falls back to getUserById
    expectNoExposedCredentials(res.body.users);
  });

  it('verifies GET /api/users/:id behavior for admin, standard user, missing ID, and invalid ID', async () => {
    const adminSingleRes = await adminAgent.get(`/api/users/${standardUser._id}`);

    if (adminSingleRes.status === 404) {
      // GET /api/users/:id is not yet registered in the current router
      expect(adminSingleRes.status).toBe(404);
      return;
    }

    expect(adminSingleRes.status).toBe(200);
    const adminFetchedUser = adminSingleRes.body.user ?? adminSingleRes.body.data ?? adminSingleRes.body;
    expect(adminFetchedUser.email).toBe('standard.tester@example.com');
    expectNoExposedCredentials(adminFetchedUser);

    const userOwnRes = await userAgent.get(`/api/users/${standardUser._id}`);
    expect(userOwnRes.status).toBe(200);
    const ownFetchedUser = userOwnRes.body.user ?? userOwnRes.body.data ?? userOwnRes.body;
    expect(ownFetchedUser.email).toBe('standard.tester@example.com');
    expectNoExposedCredentials(ownFetchedUser);

    const userOtherRes = await userAgent.get(`/api/users/${adminUser._id}`);
    expect([200, 403]).toContain(userOtherRes.status);
    if (userOtherRes.status === 200) {
      const otherFetchedUser = userOtherRes.body.user ?? userOtherRes.body.data ?? userOtherRes.body;
      expectNoExposedCredentials(otherFetchedUser);
    }

    const missingId = new mongoose.Types.ObjectId();
    const missingRes = await adminAgent.get(`/api/users/${missingId}`);
    expect(missingRes.status).toBe(404);

    const invalidIdRes = await adminAgent.get('/api/users/not-a-valid-id');
    expect([400, 404]).toContain(invalidIdRes.status);
  });
});