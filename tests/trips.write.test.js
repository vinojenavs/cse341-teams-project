import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import request from 'supertest';
import { closeDb, connectToMongoose, getDb } from '../src/db/connect.js';

const connectionString = inject('MONGODB_TEST_URI');
const testDbName = 'kizuna-rail-test';

process.env.MONGODB_URI = connectionString;
process.env.MONGODB_DB_NAME = testDbName;

const { default: app } = await import('../app.js');

async function createAuthenticatedAgent(role = 'user') {
  const db = getDb();
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const username = `${role}_${suffix}`;
  const email = `${username}@example.com`;
  const password = 'Password123!';

  const agent = request.agent(app);

  const registerRes = await agent
    .post('/register')
    .type('form')
    .send({
      displayName: `${role.toUpperCase()} Test User`,
      username,
      email,
      password,
    });

  expect([200, 302]).toContain(registerRes.status);

  if (role === 'admin') {
    const adminRole = await db.collection('roles').findOne({ name: 'admin' });
    expect(adminRole).not.toBeNull();

    await db.collection('users').updateOne(
      { username },
      { $set: { role: adminRole._id } }
    );

    const reloginRes = await agent
      .post('/login')
      .type('form')
      .send({
        loginIdentifier: username,
        password,
      });

    expect([200, 302]).toContain(reloginRes.status);
  }

  return agent;
}

describe('POST /api/trips and PUT/DELETE /api/trips/:id (Task 2: Write Tests)', () => {
  beforeAll(async () => {
    await connectToMongoose({
      connectionString,
      databaseName: testDbName,
    });
  });

  afterAll(async () => {
    await closeDb();
  });

  describe('Authentication & Authorization Guards', () => {
    it('returns 401 for unauthenticated POST, PUT, and DELETE requests', async () => {
      const postRes = await request(app)
        .post('/api/trips')
        .send({ name: 'Unauthorized Express' });

      expect(postRes.status).toBe(401);

      const putRes = await request(app)
        .put('/api/trips/alpine-panorama')
        .send({ duration: '5 hours' });

      expect(putRes.status).toBe(401);

      const deleteRes = await request(app)
        .delete('/api/trips/alpine-panorama');

      expect(deleteRes.status).toBe(401);
    });

    it('returns 403 for a non-admin authenticated user on POST, PUT, and DELETE', async () => {
      const userAgent = await createAuthenticatedAgent('user');

      const postRes = await userAgent
        .post('/api/trips')
        .send({ name: 'User Forbidden Express' });

      expect(postRes.status).toBe(403);

      const putRes = await userAgent
        .put('/api/trips/alpine-panorama')
        .send({ duration: '5 hours' });

      expect(putRes.status).toBe(403);

      const deleteRes = await userAgent
        .delete('/api/trips/alpine-panorama');

      expect(deleteRes.status).toBe(403);
    });
  });

  describe('Admin Create (POST /api/trips)', () => {
    it('creates a new trip as admin and persists it in the database', async () => {
      const adminAgent = await createAuthenticatedAgent('admin');
      const db = getDb();

      const newTripPayload = {
        name: 'Mount Fuji Scenic Liner',
        region: 'central',
        startStation: 'shinjuku',
        endStation: 'kawaguchiko',
        duration: '2 hours',
        distance: 92,
        bestSeason: 'autumn',
        operatingMonths: [9, 10, 11],
      };

      const res = await adminAgent
        .post('/api/trips')
        .send(newTripPayload);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        message: 'Trip created successfully',
        data: {
          id: 'mount-fuji-scenic-liner',
          name: 'Mount Fuji Scenic Liner',
          region: 'central',
          startStation: 'shinjuku',
          endStation: 'kawaguchiko',
          duration: '2 hours',
          distance: 92,
          bestSeason: 'autumn',
        },
      });

      const createdDoc = await db
        .collection('trips')
        .findOne({ id: 'mount-fuji-scenic-liner' });

      expect(createdDoc).not.toBeNull();
      expect(createdDoc.name).toBe('Mount Fuji Scenic Liner');

      const getRes = await request(app).get('/api/trips/mount-fuji-scenic-liner');
      expect(getRes.status).toBe(200);
      expect(getRes.body.name).toBe('Mount Fuji Scenic Liner');
    });

    it('returns 400 when creating a trip without a name as admin', async () => {
      const adminAgent = await createAuthenticatedAgent('admin');

      const res = await adminAgent
        .post('/api/trips')
        .send({ region: 'central' });

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({
        message: 'Trip name is required.',
      });
    });
  });

  describe('Admin Update (PUT /api/trips/:id)', () => {
    it('updates an existing seeded trip and persists changes in the database', async () => {
      const adminAgent = await createAuthenticatedAgent('admin');
      const db = getDb();

      const targetTrip = await db
        .collection('trips')
        .findOne({ id: 'alpine-panorama' });

      expect(targetTrip).not.toBeNull();

      const updatedPayload = {
        duration: '5.5 hours',
        distance: 185,
      };

      const res = await adminAgent
        .put(`/api/trips/${targetTrip.id}`)
        .send(updatedPayload);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        message: 'Trip updated successfully',
        data: {
          id: targetTrip.id,
          duration: '5.5 hours',
          distance: 185,
        },
      });

      const updatedDoc = await db
        .collection('trips')
        .findOne({ id: targetTrip.id });

      expect(updatedDoc).not.toBeNull();
      expect(updatedDoc.duration).toBe('5.5 hours');
      expect(updatedDoc.distance).toBe(185);
    });

    it('returns 404 when updating a nonexistent trip ID as admin', async () => {
      const adminAgent = await createAuthenticatedAgent('admin');

      const res = await adminAgent
        .put('/api/trips/nonexistent-trip-id-999')
        .send({ duration: '3 hours' });

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({
        message: 'Trip not found',
      });
    });
  });

  describe('Admin Delete (DELETE /api/trips/:id)', () => {
    it('deletes an existing seeded trip and removes it from the database', async () => {
      const adminAgent = await createAuthenticatedAgent('admin');
      const db = getDb();

      const targetTrip = await db
        .collection('trips')
        .findOne({ id: 'winter-wetlands' });

      expect(targetTrip).not.toBeNull();

      const deleteRes = await adminAgent
        .delete(`/api/trips/${targetTrip.id}`);

      expect(deleteRes.status).toBe(200);
      expect(deleteRes.body).toMatchObject({
        message: 'Trip deleted successfully',
        deletedId: targetTrip.id,
      });

      const deletedDoc = await db
        .collection('trips')
        .findOne({ id: targetTrip.id });

      expect(deletedDoc).toBeNull();

      const getRes = await request(app).get(`/api/trips/${targetTrip.id}`);
      expect(getRes.status).toBe(404);
    });

    it('returns 404 when deleting a nonexistent trip ID as admin', async () => {
      const adminAgent = await createAuthenticatedAgent('admin');

      const res = await adminAgent
        .delete('/api/trips/nonexistent-trip-id-999');

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({
        message: 'Trip not found',
      });
    });
  });
});