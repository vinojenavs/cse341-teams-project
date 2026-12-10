import { afterAll, beforeAll, describe, expect, it, inject } from 'vitest';
import request from 'supertest';
import { closeDb, connectToMongoose, getDb } from '../src/db/connect.js';

const connectionString = inject('MONGODB_TEST_URI');
const testDbName = 'kizuna-rail-test';

process.env.MONGODB_URI = connectionString;
process.env.MONGODB_DB_NAME = testDbName;

const { default: app } = await import('../app.js');

describe('GET /api/trips and GET /api/trips/:id (Task 1: Read Tests)', () => {
  beforeAll(async () => {
    await connectToMongoose({
      connectionString,
      databaseName: testDbName,
    });
  });

  afterAll(async () => {
    await closeDb();
  });

  it('returns 200 and includes seeded trips in GET /api/trips', async () => {
    const db = getDb();
    const expectedTrip = await db
      .collection('trips')
      .findOne({ id: 'alpine-panorama' });

    expect(expectedTrip).not.toBeNull();

    const response = await request(app).get('/api/trips');

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);
    expect(response.body.data.length).toBeGreaterThanOrEqual(6);

    const foundTrip = response.body.data.find(
      (trip) => trip.id === expectedTrip.id
    );

    expect(foundTrip).toBeDefined();
    expect(foundTrip).toMatchObject({
      id: 'alpine-panorama',
      name: 'Alpine Panorama Express',
      region: 'central',
      startStation: 'nagoya',
      endStation: 'toyama',
      duration: '4.5 hours',
      distance: 180,
      bestSeason: 'autumn',
    });
    expect(Array.isArray(foundTrip.operatingMonths)).toBe(true);
  });

  it('returns 200 and trip details for an existing trip ID in GET /api/trips/:id', async () => {
    const db = getDb();
    const seededTrip = await db
      .collection('trips')
      .findOne({ name: 'Coastal Breeze Line' });

    expect(seededTrip).not.toBeNull();

    const response = await request(app).get(`/api/trips/${seededTrip.id}`);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: seededTrip.id,
      name: 'Coastal Breeze Line',
      region: 'northern',
      startStation: 'aomori',
      endStation: 'akita',
      duration: '5 hours',
      distance: 147,
      bestSeason: 'summer',
    });
    expect(Array.isArray(response.body.highlights)).toBe(true);
    expect(Array.isArray(response.body.operatingMonths)).toBe(true);
  });

  it('returns 404 when requesting a trip ID that does not exist', async () => {
    const response = await request(app).get('/api/trips/nonexistent-trip-id-999');

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({
      message: 'Trip not found',
    });
  });
});