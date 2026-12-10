import { afterAll, beforeAll, beforeEach, describe, expect, inject, it } from 'vitest';
import request from 'supertest';
import { closeDb, connectToMongoose, getDb } from '../src/db/connect.js';

const connectionString = inject('MONGODB_TEST_URI');
const testDbName = 'kizuna-rail-test';

process.env.MONGODB_URI = connectionString;
process.env.MONGODB_DB_NAME = testDbName;

const { default: app } = await import('../app.js');

async function ensureTripTextIndex() {
  const db = getDb();
  await db.collection('trips').createIndex({
    name: 'text',
    description: 'text',
    region: 'text',
    startStation: 'text',
    endStation: 'text',
    bestSeason: 'text',
  });
}

describe('GET /api/trips pagination, filtering, and search (Task 3)', () => {
  beforeAll(async () => {
    await connectToMongoose({
      connectionString,
      databaseName: testDbName,
    });
    await ensureTripTextIndex();
  });

  beforeEach(async () => {
    await ensureTripTextIndex();
  });

  afterAll(async () => {
    await closeDb();
  });

  it('returns default pagination metadata on GET /api/trips', async () => {
    const res = await request(app).get('/api/trips');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.pagination).toMatchObject({
      page: 1,
      limit: 10,
      hasPreviousPage: false,
    });
    expect(res.body.pagination.totalItems).toBeGreaterThan(0);
    expect(res.body.pagination.totalPages).toBeGreaterThanOrEqual(1);
  });

  it('paginates results including partial last page metadata', async () => {
    const res = await request(app).get('/api/trips?page=2&limit=4');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data.length).toBeLessThanOrEqual(4);
    expect(res.body.pagination).toMatchObject({
      page: 2,
      limit: 4,
      hasPreviousPage: true,
    });
    expect(res.body.pagination.totalItems).toBeGreaterThan(4);
    expect(res.body.pagination.totalPages).toBeGreaterThanOrEqual(2);
  });

  it('supports sorting via sort and order query parameters', async () => {
    const res = await request(app).get('/api/trips?sort=name&order=desc&limit=5');

    expect(res.status).toBe(200);
    const names = res.body.data.map((trip) => trip.name);
    const sortedDesc = [...names].sort((a, b) =>
      b.localeCompare(a, undefined, { sensitivity: 'base' })
    );
    expect(names).toEqual(sortedDesc);
  });

  it('filters trips by region case-insensitively', async () => {
    const res = await request(app).get('/api/trips?region=central');

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    for (const trip of res.body.data) {
      expect(trip.region.toLowerCase()).toBe('central');
    }
    expect(res.body.query).toMatchObject({ region: 'central' });
  });

  it('filters trips by bestSeason case-insensitively', async () => {
    const res = await request(app).get('/api/trips?bestSeason=autumn');

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    for (const trip of res.body.data) {
      expect(trip.bestSeason.toLowerCase()).toBe('autumn');
    }
    expect(res.body.query).toMatchObject({ bestSeason: 'autumn' });
  });

  it('searches trips by keyword using q parameter', async () => {
    const res = await request(app).get('/api/trips?q=Alpine');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.some((trip) => trip.id === 'alpine-panorama')).toBe(true);
    expect(res.body.query).toMatchObject({ q: 'Alpine' });
  });

  it('returns empty data and zero totalItems for a non-matching query', async () => {
    const res = await request(app).get('/api/trips?q=NonexistentXYZKeyword987');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.pagination).toMatchObject({
      totalItems: 0,
      totalPages: 0,
      hasNextPage: false,
    });
  });

  it('returns 400 for invalid pagination or sort parameters', async () => {
    const badPagination = await request(app).get('/api/trips?page=0&limit=100');
    expect(badPagination.status).toBe(400);
    expect(Array.isArray(badPagination.body.errors)).toBe(true);

    const badSort = await request(app).get('/api/trips?sort=invalidField');
    expect(badSort.status).toBe(400);
    expect(Array.isArray(badSort.body.errors)).toBe(true);
  });
});