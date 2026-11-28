const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../app');
const villageRepository = require('../repositories/villageRepository');
const recordRepository = require('../repositories/populationRecordRepository');
const villageLocationRepository = require('../repositories/villageLocationRepository');
const { createCache, appCache } = require('../utils/cache');
const { createAdminToken, createUserToken } = require('./helpers');

const BASE = '/api/v1';

// ---------------------------------------------------------------------------
// Unit tests: the cache utility on its own
// ---------------------------------------------------------------------------
describe('Cache: createCache', () => {
  let time;
  const clock = () => time;

  beforeEach(() => {
    time = 1000;
  });

  it('returns the loaded value and then serves it from the cache', () => {
    const cache = createCache({ ttlMs: 100, now: clock });
    const loader = jest.fn(() => ({ a: 1 }));

    expect(cache.wrap('k', loader)).toEqual({ a: 1 });
    expect(cache.wrap('k', loader)).toEqual({ a: 1 });
    expect(loader).toHaveBeenCalledTimes(1);
    expect(cache.stats()).toMatchObject({ hits: 1, misses: 1, size: 1 });
  });

  it('expires entries after the TTL', () => {
    const cache = createCache({ ttlMs: 100, now: clock });
    const loader = jest.fn(() => 'value');

    cache.wrap('k', loader);
    time += 99;
    cache.wrap('k', loader);
    expect(loader).toHaveBeenCalledTimes(1);

    time += 1;
    cache.wrap('k', loader);
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it('never caches null or undefined (so "not found" is not remembered)', () => {
    const cache = createCache({ now: clock });
    const loader = jest.fn(() => null);

    cache.wrap('k', loader);
    cache.wrap('k', loader);
    expect(loader).toHaveBeenCalledTimes(2);
    expect(cache.stats().size).toBe(0);
  });

  it('does not cache when the loader throws', () => {
    const cache = createCache({ now: clock });
    const loader = jest.fn(() => {
      throw new Error('db down');
    });

    expect(() => cache.wrap('k', loader)).toThrow('db down');
    expect(cache.stats().size).toBe(0);
  });

  it('evicts the oldest entry when maxSize is reached', () => {
    const cache = createCache({ maxSize: 2, now: clock });

    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);

    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('b')).toBe(2);
    expect(cache.get('c')).toBe(3);
    expect(cache.stats().evictions).toBe(1);
  });

  it('deleteByPrefix removes only the matching group', () => {
    const cache = createCache({ now: clock });
    cache.set('population:1:latest', 'x');
    cache.set('population:1:history:a', 'x');
    cache.set('population:12:latest', 'x');

    expect(cache.deleteByPrefix('population:1:')).toBe(2);
    expect(cache.get('population:1:latest')).toBeUndefined();
    expect(cache.get('population:12:latest')).toBe('x');
  });

  it('goes straight to the loader when disabled', () => {
    const cache = createCache({ enabled: false, now: clock });
    const loader = jest.fn(() => 'value');

    cache.wrap('k', loader);
    cache.wrap('k', loader);
    expect(loader).toHaveBeenCalledTimes(2);
    expect(cache.stats().size).toBe(0);
  });

  it('setEnabled(false) empties the cache', () => {
    const cache = createCache({ now: clock });
    cache.set('k', 'v');

    cache.setEnabled(false);
    cache.setEnabled(true);
    expect(cache.get('k')).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// Integration tests: Feature 2 and 3 reads are cached and invalidated on writes.
// A direct repository write bypasses the services, so it is NOT invalidated:
// seeing the old value proves the response came from the cache.
// ---------------------------------------------------------------------------
describe('Cache: Geography and Population reads', () => {
  let adminToken;
  let userToken;
  let adminId;
  let counter = 0;

  const authed = (method, url, token = adminToken) =>
    request(app)[method](url).set('Authorization', `Bearer ${token}`);

  const seedVillage = () => {
    counter += 1;
    return villageRepository.createVillage(
      { currentName: `Cache Test Village ${counter}`, governorate: 'Nablus' },
      adminId
    ).id;
  };

  const locationBody = (overrides = {}) => ({
    latitude: 32.2211,
    longitude: 35.2544,
    coordinatesSource: 'OpenStreetMap',
    locationSummary: 'Located near Nablus',
    ...overrides,
  });

  beforeAll(async () => {
    adminToken = await createAdminToken();
    userToken = await createUserToken();
    adminId = jwt.decode(adminToken).userId;
    appCache.setEnabled(true);
  });

  afterAll(() => {
    appCache.setEnabled(false);
  });

  beforeEach(() => {
    appCache.clear();
  });

  describe('Population history', () => {
    const seedRecord = (villageId, row) =>
      recordRepository.createRecord(
        villageId,
        { datePrecision: 'day', source: 'PCBS census', ...row },
        adminId
      );

    it('serves repeated history reads from the cache (200)', async () => {
      const villageId = seedVillage();
      seedRecord(villageId, { population: 500, referenceDate: '1997-12-01' });
      const url = `${BASE}/villages/${villageId}/population`;

      const first = await request(app).get(url);
      seedRecord(villageId, { population: 600, referenceDate: '2007-12-01' });
      const second = await request(app).get(url);

      expect(first.body.pagination.total).toBe(1);
      expect(second.body.pagination.total).toBe(1); // stale on purpose = cached
    });

    it('uses a separate entry for each query (200)', async () => {
      const villageId = seedVillage();
      seedRecord(villageId, { population: 500, referenceDate: '1997-12-01' });
      seedRecord(villageId, { population: 600, referenceDate: '2007-12-01' });
      const url = `${BASE}/villages/${villageId}/population`;

      const asc = await request(app).get(`${url}?order=asc`);
      const desc = await request(app).get(`${url}?order=desc`);

      expect(asc.body.data[0].population).toBe(500);
      expect(desc.body.data[0].population).toBe(600);
    });

    it('refreshes history and latest after an admin create (201)', async () => {
      const villageId = seedVillage();
      seedRecord(villageId, { population: 500, referenceDate: '1997-12-01' });
      const url = `${BASE}/villages/${villageId}/population`;

      await request(app).get(url);
      await request(app).get(`${url}/latest`);

      const created = await authed('post', url).send({
        population: 600,
        referenceDate: '2007-12-01',
        source: 'PCBS census',
      });
      expect(created.status).toBe(201);

      const history = await request(app).get(url);
      const latest = await request(app).get(`${url}/latest`);
      expect(history.body.pagination.total).toBe(2);
      expect(latest.body.data.population).toBe(600);
    });

    it('refreshes after an admin update and delete (200)', async () => {
      const villageId = seedVillage();
      const record = seedRecord(villageId, {
        population: 500,
        referenceDate: '1997-12-01',
      });
      const url = `${BASE}/villages/${villageId}/population`;

      await request(app).get(`${url}/latest`);
      const updated = await authed('put', `${url}/${record.id}`).send({
        population: 520,
      });
      expect(updated.status).toBe(200);
      expect(
        (await request(app).get(`${url}/latest`)).body.data.population
      ).toBe(520);

      await request(app).get(url);
      const deleted = await authed('delete', `${url}/${record.id}`);
      expect(deleted.status).toBe(200);
      expect((await request(app).get(url)).body.pagination.total).toBe(0);
      expect((await request(app).get(`${url}/latest`)).status).toBe(404);
    });

    it('refreshes after an admin approves a user request (200)', async () => {
      const villageId = seedVillage();
      seedRecord(villageId, { population: 500, referenceDate: '1997-12-01' });
      const url = `${BASE}/villages/${villageId}/population`;
      await request(app).get(url);

      const submitted = await authed(
        'post',
        `${BASE}/population-record-requests`,
        userToken
      ).send({
        villageId,
        action: 'create',
        data: {
          population: 600,
          referenceDate: '2007-12-01',
          source: 'PCBS census',
        },
      });
      expect(submitted.status).toBe(201);

      // a pending request must not change the cached history
      expect((await request(app).get(url)).body.pagination.total).toBe(1);

      const approved = await authed(
        'patch',
        `${BASE}/population-record-requests/${submitted.body.data.id}/approve`
      ).send({});
      expect(approved.status).toBe(200);
      expect((await request(app).get(url)).body.pagination.total).toBe(2);
    });

    it('does not remember "not found" (404 then 200)', async () => {
      const villageId = seedVillage();
      const url = `${BASE}/villages/${villageId}/population/latest`;

      expect((await request(app).get(url)).status).toBe(404);
      seedRecord(villageId, { population: 500, referenceDate: '1997-12-01' });
      expect((await request(app).get(url)).status).toBe(200);
    });

    it('still answers 404 for a deleted village even if cached (404)', async () => {
      const villageId = seedVillage();
      seedRecord(villageId, { population: 500, referenceDate: '1997-12-01' });
      const url = `${BASE}/villages/${villageId}/population`;

      expect((await request(app).get(url)).status).toBe(200);
      villageRepository.deleteVillage(villageId, adminId);
      expect((await request(app).get(url)).status).toBe(404);
    });
  });

  describe('Village location', () => {
    it('serves repeated location reads from the cache (200)', async () => {
      const villageId = seedVillage();
      const url = `${BASE}/villages/${villageId}/location`;
      await authed('post', url).send(locationBody());

      const first = await request(app).get(url);
      villageLocationRepository.updateVillageLocationByVillageId(
        villageId,
        { terrain: 'Changed behind the cache' },
        adminId
      );
      const second = await request(app).get(url);

      expect(second.body.data.terrain).toBe(first.body.data.terrain);
    });

    it('refreshes after an admin update (200)', async () => {
      const villageId = seedVillage();
      const url = `${BASE}/villages/${villageId}/location`;
      await authed('post', url).send(locationBody({ terrain: 'Hilly' }));

      await request(app).get(url);
      await request(app).get(`${url}/terrain`);
      const updated = await authed('put', url).send({ terrain: 'Mountainous' });
      expect(updated.status).toBe(200);

      expect((await request(app).get(url)).body.data.terrain).toBe(
        'Mountainous'
      );
      expect((await request(app).get(`${url}/terrain`)).body.data.terrain).toBe(
        'Mountainous'
      );
    });

    it('answers 404 after the location is deleted (404)', async () => {
      const villageId = seedVillage();
      const url = `${BASE}/villages/${villageId}/location`;
      await authed('post', url).send(locationBody());

      expect((await request(app).get(`${url}/coordinates`)).status).toBe(200);
      await authed('delete', url);
      expect((await request(app).get(`${url}/coordinates`)).status).toBe(404);
    });

    it('refreshes nearby searches when a location is added (200)', async () => {
      const first = seedVillage();
      const second = seedVillage();
      await authed('post', `${BASE}/villages/${first}/location`).send(
        locationBody({ latitude: 32.5, longitude: 35.5 })
      );
      const search = `${BASE}/villages/location/nearby?lat=32.5&lng=35.5&radiusKm=10`;

      const before = await request(app).get(search);
      expect(before.body.data).toHaveLength(1);
      expect((await request(app).get(search)).body.data).toHaveLength(1);

      await authed('post', `${BASE}/villages/${second}/location`).send(
        locationBody({ latitude: 32.51, longitude: 35.51 })
      );
      const after = await request(app).get(search);
      expect(after.body.data).toHaveLength(2);
    });
  });

  describe('Neighboring locations', () => {
    const neighbor = {
      neighborName: 'Beit Furik',
      neighborType: 'Village',
      direction: 'east',
      distanceKm: 5.5,
      sourceInfo: 'Official geographic source',
    };

    it('refreshes the list after create, update and delete (200)', async () => {
      const villageId = seedVillage();
      const url = `${BASE}/villages/${villageId}/neighboring-locations`;

      expect((await request(app).get(url)).body.data).toHaveLength(0);

      const created = await authed('post', url).send(neighbor);
      expect(created.status).toBe(201);
      const id = created.body.data.id;
      expect((await request(app).get(url)).body.data).toHaveLength(1);

      await request(app).get(url);
      await authed('put', `${url}/${id}`).send({ direction: 'west' });
      expect((await request(app).get(url)).body.data[0].direction).toBe('west');

      await authed('delete', `${url}/${id}`);
      expect((await request(app).get(url)).body.data).toHaveLength(0);
    });
  });
});

