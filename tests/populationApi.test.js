const request = require('supertest');
const jwt = require('jsonwebtoken');
const { eq } = require('drizzle-orm');
const app = require('../app');
const { db } = require('../db');
const villageRepository = require('../repositories/villageRepository');
const recordRepository = require('../repositories/populationRecordRepository');
const {
  populationRecordRequestHistory,
} = require('../db/populationRecords.schema');
const { createAdminToken, createUserToken } = require('./helpers');

let adminToken;
let userToken;
let adminId;
let userId;
let villageCounter = 0;

beforeAll(async () => {
  adminToken = await createAdminToken();
  userToken = await createUserToken();
  adminId = jwt.decode(adminToken).userId;
  userId = jwt.decode(userToken).userId;
});

const BASE = '/api/v1';
const REQUESTS = `${BASE}/population-record-requests`;
const MISSING = 999999;

const populationUrl = (villageId, suffix = '') =>
  `${BASE}/villages/${villageId}/population${suffix}`;

const authed = (method, url, token) =>
  request(app)[method](url).set('Authorization', `Bearer ${token}`);

const newRecord = (overrides = {}) => ({
  population: 500,
  referenceDate: '1997-12-01',
  source: 'PCBS census',
  ...overrides,
});

const THREE = [
  { population: 500, referenceDate: '1997-12-01' },
  { population: 600, referenceDate: '2007-12-01' },
  { population: 750, referenceDate: '2017-10-01' },
];

const seedVillage = (rows = []) => {
  villageCounter += 1;
  const village = villageRepository.createVillage(
    {
      currentName: `Population Test Village ${villageCounter}`,
      governorate: 'Nablus',
    },
    adminId
  );
  const records = rows.map((row) =>
    recordRepository.createRecord(
      village.id,
      { datePrecision: 'day', source: 'PCBS census', ...row },
      adminId
    )
  );
  return { villageId: village.id, records };
};

const historyRows = (villageId) =>
  db
    .select()
    .from(populationRecordRequestHistory)
    .where(eq(populationRecordRequestHistory.villageId, villageId))
    .all();

const createAsAdmin = (villageId, body) =>
  authed('post', populationUrl(villageId), adminToken).send(body);

const listRecords = (villageId, query = '') =>
  request(app).get(populationUrl(villageId) + query);

const getRecord = (villageId, id) =>
  request(app).get(populationUrl(villageId, `/${id}`));

const submit = (body, token = userToken) =>
  authed('post', REQUESTS, token).send(body);

const review = (id, decision, body = {}, token = adminToken) =>
  authed('patch', `${REQUESTS}/${id}/${decision}`, token).send(body);

const expectError = (res, status, code) => {
  expect(res.status).toBe(status);
  expect(res.body.success).toBe(false);
  expect(res.body.code).toBe(code);
};

const fieldsOf = (res) => res.body.errors.map((error) => error.field);

const submitOk = async (body) => {
  const res = await submit(body);
  expect(res.status).toBe(201);
  return res.body.data.id;
};

const pendingIds = async () => {
  const res = await authed('get', REQUESTS, adminToken);
  expect(res.status).toBe(200);
  return res.body.data.map((row) => row.id);
};

describe('Population: permissions', () => {
  let villageId;
  let recordId;

  beforeAll(() => {
    const seeded = seedVillage([THREE[0]]);
    villageId = seeded.villageId;
    recordId = seeded.records[0].id;
  });

  it('rejects a create without a token (401)', async () => {
    const res = await request(app)
      .post(populationUrl(villageId))
      .send(newRecord({ referenceDate: '2001-01-01' }));

    expectError(res, 401, 'AUTH_TOKEN_REQUIRED');
  });

  it('rejects a create with a malformed token (401)', async () => {
    const res = await authed(
      'post',
      populationUrl(villageId),
      'not-a-real-token'
    ).send(newRecord({ referenceDate: '2001-01-01' }));

    expectError(res, 401, 'INVALID_TOKEN');
  });

  it('forbids a normal user from creating a record directly (403)', async () => {
    const res = await authed('post', populationUrl(villageId), userToken).send(
      newRecord({ referenceDate: '2001-01-01' })
    );

    expectError(res, 403, 'FORBIDDEN');
    const list = await listRecords(villageId);
    expect(list.body.pagination.total).toBe(1);
  });

  it('rejects an update without a token (401) and from a normal user (403)', async () => {
    const noToken = await request(app)
      .put(populationUrl(villageId, `/${recordId}`))
      .send({ population: 510 });
    expectError(noToken, 401, 'AUTH_TOKEN_REQUIRED');

    const asUser = await authed(
      'put',
      populationUrl(villageId, `/${recordId}`),
      userToken
    ).send({ population: 510 });
    expectError(asUser, 403, 'FORBIDDEN');

    const unchanged = await getRecord(villageId, recordId);
    expect(unchanged.body.data.population).toBe(500);
  });

  it('rejects a delete without a token (401) and from a normal user (403)', async () => {
    const noToken = await request(app).delete(
      populationUrl(villageId, `/${recordId}`)
    );
    expectError(noToken, 401, 'AUTH_TOKEN_REQUIRED');

    const asUser = await authed(
      'delete',
      populationUrl(villageId, `/${recordId}`),
      userToken
    );
    expectError(asUser, 403, 'FORBIDDEN');

    const stillThere = await getRecord(villageId, recordId);
    expect(stillThere.status).toBe(200);
  });

  it('lets anyone read the history without a token (200)', async () => {
    const res = await listRecords(villageId);
    expect(res.status).toBe(200);
  });
});

describe('Population: create (admin)', () => {
  it('creates a record with the unified response (201)', async () => {
    const { villageId } = seedVillage();
    const res = await createAsAdmin(villageId, newRecord());

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Population record created successfully');
    expect(res.body.data).toMatchObject({
      villageId,
      population: 500,
      referenceDate: '1997-12-01',
      datePrecision: 'day',
      source: 'PCBS census',
      sourceReference: null,
      notes: null,
      createdBy: adminId,
    });
    expect(res.body.data.id).toEqual(expect.any(Number));
  });

  it('stores the optional fields (201)', async () => {
    const { villageId } = seedVillage();
    const res = await createAsAdmin(
      villageId,
      newRecord({
        datePrecision: 'year',
        sourceReference: 'Table 4, page 12',
        notes: 'Estimate, not a census',
      })
    );

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      datePrecision: 'year',
      sourceReference: 'Table 4, page 12',
      notes: 'Estimate, not a census',
    });
  });

  it('trims the source (201)', async () => {
    const { villageId } = seedVillage();
    const res = await createAsAdmin(
      villageId,
      newRecord({ source: '   PCBS   ' })
    );

    expect(res.status).toBe(201);
    expect(res.body.data.source).toBe('PCBS');
  });

  it('accepts a population of 0 (201)', async () => {
    const { villageId } = seedVillage();
    const res = await createAsAdmin(villageId, newRecord({ population: 0 }));

    expect(res.status).toBe(201);
    expect(res.body.data.population).toBe(0);
  });

  it('can be read back right after it was created (200)', async () => {
    const { villageId } = seedVillage();
    const created = await createAsAdmin(villageId, newRecord());
    const res = await getRecord(villageId, created.body.data.id);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      population: 500,
      referenceDate: '1997-12-01',
    });
  });

  it('rejects a second record on the same date (409)', async () => {
    const { villageId } = seedVillage();
    await createAsAdmin(villageId, newRecord());
    const res = await createAsAdmin(villageId, newRecord({ population: 510 }));

    expectError(res, 409, 'POPULATION_RECORD_ALREADY_EXISTS');
    const list = await listRecords(villageId);
    expect(list.body.pagination.total).toBe(1);
  });

  it('allows the same date in another village (201)', async () => {
    const first = seedVillage();
    const second = seedVillage();

    expect((await createAsAdmin(first.villageId, newRecord())).status).toBe(
      201
    );
    expect((await createAsAdmin(second.villageId, newRecord())).status).toBe(
      201
    );
  });

  describe('consistency rules', () => {
    it('allows exactly 4x and rejects anything above (400)', async () => {
      const { villageId } = seedVillage([
        { population: 100, referenceDate: '2000-01-01' },
      ]);

      const tooHigh = await createAsAdmin(
        villageId,
        newRecord({ population: 401, referenceDate: '2001-01-01' })
      );
      expectError(tooHigh, 400, 'POPULATION_INCONSISTENT');

      const limit = await createAsAdmin(
        villageId,
        newRecord({ population: 400, referenceDate: '2001-01-01' })
      );
      expect(limit.status).toBe(201);
    });

    it('allows exactly 1/4 and rejects anything below (400)', async () => {
      const { villageId } = seedVillage([
        { population: 100, referenceDate: '2000-01-01' },
      ]);

      const tooLow = await createAsAdmin(
        villageId,
        newRecord({ population: 24, referenceDate: '2001-01-01' })
      );
      expectError(tooLow, 400, 'POPULATION_INCONSISTENT');

      const limit = await createAsAdmin(
        villageId,
        newRecord({ population: 25, referenceDate: '2001-01-01' })
      );
      expect(limit.status).toBe(201);
    });

    it('explains which record it conflicts with', async () => {
      const { villageId } = seedVillage([
        { population: 100, referenceDate: '1990-01-01' },
      ]);
      const res = await createAsAdmin(
        villageId,
        newRecord({ population: 1000, referenceDate: '2005-06-01' })
      );

      expectError(res, 400, 'POPULATION_INCONSISTENT');
      expect(res.body.errors).toHaveLength(1);
      expect(res.body.errors[0].field).toBe('population');
      expect(res.body.errors[0].message).toContain('1990-01-01');
      expect(res.body.errors[0].message).toContain('100');
    });

    it('checks the record BEFORE and AFTER the new date (400, two errors)', async () => {
      const { villageId } = seedVillage([
        { population: 100, referenceDate: '1990-01-01' },
        { population: 100, referenceDate: '2010-01-01' },
      ]);
      const res = await createAsAdmin(
        villageId,
        newRecord({ population: 1000, referenceDate: '2000-01-01' })
      );

      expectError(res, 400, 'POPULATION_INCONSISTENT');
      expect(res.body.errors).toHaveLength(2);
    });

    it('accepts a value between two records when it fits both (201)', async () => {
      const { villageId } = seedVillage([
        { population: 100, referenceDate: '1990-01-01' },
        { population: 400, referenceDate: '2010-01-01' },
      ]);
      const res = await createAsAdmin(
        villageId,
        newRecord({ population: 200, referenceDate: '2000-01-01' })
      );

      expect(res.status).toBe(201);
    });

    it('never compares against a population of 0 (201)', async () => {
      const { villageId } = seedVillage([
        { population: 100, referenceDate: '2000-01-01' },
      ]);

      const toZero = await createAsAdmin(
        villageId,
        newRecord({ population: 0, referenceDate: '2005-01-01' })
      );
      expect(toZero.status).toBe(201);

      const fromZero = await createAsAdmin(
        villageId,
        newRecord({ population: 5000, referenceDate: '2010-01-01' })
      );
      expect(fromZero.status).toBe(201);
    });

    it('stores nothing when a record is rejected', async () => {
      const { villageId } = seedVillage([
        { population: 100, referenceDate: '2000-01-01' },
      ]);
      await createAsAdmin(
        villageId,
        newRecord({ population: 9999, referenceDate: '2001-01-01' })
      );

      const list = await listRecords(villageId);
      expect(list.body.pagination.total).toBe(1);
    });
  });

  describe('validation (400)', () => {
    it.each([
      ['a future date', { referenceDate: '2099-01-01' }, 'referenceDate'],
      ['a date before 1800', { referenceDate: '1700-01-01' }, 'referenceDate'],
      ['an impossible date', { referenceDate: '1997-02-30' }, 'referenceDate'],
      [
        'a badly formatted date',
        { referenceDate: '01/12/1997' },
        'referenceDate',
      ],
      ['a negative population', { population: -5 }, 'population'],
      ['a decimal population', { population: 12.5 }, 'population'],
      ['a population above 1,000,000', { population: 1000001 }, 'population'],
      ['a population sent as text', { population: '500' }, 'population'],
      ['an invalid datePrecision', { datePrecision: 'month' }, 'datePrecision'],
      ['a too-short source', { source: 'a' }, 'source'],
      ['notes above 1000 characters', { notes: 'a'.repeat(1001) }, 'notes'],
    ])('rejects %s', async (label, overrides, field) => {
      const { villageId } = seedVillage();
      const res = await createAsAdmin(villageId, newRecord(overrides));

      expectError(res, 400, 'VALIDATION_FAILED');
      expect(fieldsOf(res)).toContain(field);
    });

    it('rejects a missing source', async () => {
      const { villageId } = seedVillage();
      const withoutSource = newRecord();
      delete withoutSource.source;
      const res = await createAsAdmin(villageId, withoutSource);

      expectError(res, 400, 'VALIDATION_FAILED');
      expect(fieldsOf(res)).toContain('source');
    });

    it('reports every missing field on an empty body', async () => {
      const { villageId } = seedVillage();
      const res = await createAsAdmin(villageId, {});

      expectError(res, 400, 'VALIDATION_FAILED');
      expect(fieldsOf(res)).toEqual(
        expect.arrayContaining(['population', 'referenceDate', 'source'])
      );
    });

    it.each([
      ['an unknown field', { foo: 1 }],
      ['villageId in the body', { villageId: 2 }],
      ['createdBy in the body', { createdBy: 1 }],
    ])('rejects %s (mass assignment)', async (label, extra) => {
      const { villageId } = seedVillage();
      const res = await createAsAdmin(villageId, newRecord(extra));

      expectError(res, 400, 'VALIDATION_FAILED');
    });

    it('rejects a village id that is not a number (400)', async () => {
      const res = await createAsAdmin('abc', newRecord());

      expectError(res, 400, 'VALIDATION_FAILED');
      expect(res.body.message).toBe('Invalid path parameters');
      expect(fieldsOf(res)).toContain('villageId');
    });

    it('rejects a village id that is not an integer (400)', async () => {
      const res = await createAsAdmin('1.5', newRecord());
      expectError(res, 400, 'VALIDATION_FAILED');
    });
  });

  it('returns 404 for a village that does not exist', async () => {
    const res = await createAsAdmin(MISSING, newRecord());
    expectError(res, 404, 'VILLAGE_NOT_FOUND');
  });

  it('writes a "Direct admin change" row to the history (201)', async () => {
    const { villageId } = seedVillage();
    const res = await createAsAdmin(villageId, newRecord());
    const rows = historyRows(villageId);

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      action: 'create',
      decision: 'approved',
      reviewNote: 'Direct admin change',
      populationRecordId: res.body.data.id,
      requestedBy: adminId,
      reviewedBy: adminId,
    });
    expect(rows[0].requestedData.population).toBe(500);
  });
});

describe('Population: read', () => {
  let villageId;
  let records;
  let otherVillageId;

  beforeAll(() => {
    ({ villageId, records } = seedVillage(THREE));
    ({ villageId: otherVillageId } = seedVillage());
  });

  it('returns the history oldest first with pagination (200)', async () => {
    const res = await listRecords(villageId);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.map((row) => row.referenceDate)).toEqual([
      '1997-12-01',
      '2007-12-01',
      '2017-10-01',
    ]);
    expect(res.body.pagination).toEqual({
      page: 1,
      limit: 20,
      total: 3,
      totalPages: 1,
    });
  });

  it('sorts newest first with order=desc (200)', async () => {
    const res = await listRecords(villageId, '?order=desc');

    expect(res.status).toBe(200);
    expect(res.body.data.map((row) => row.referenceDate)).toEqual([
      '2017-10-01',
      '2007-12-01',
      '1997-12-01',
    ]);
  });

  it('filters with "from" (inclusive) (200)', async () => {
    const res = await listRecords(villageId, '?from=2007-12-01');

    expect(res.body.data.map((row) => row.referenceDate)).toEqual([
      '2007-12-01',
      '2017-10-01',
    ]);
    expect(res.body.pagination.total).toBe(2);
  });

  it('filters with "to" (inclusive) (200)', async () => {
    const res = await listRecords(villageId, '?to=2007-12-01');

    expect(res.body.data.map((row) => row.referenceDate)).toEqual([
      '1997-12-01',
      '2007-12-01',
    ]);
  });

  it('filters with "from" and "to" together (200)', async () => {
    const res = await listRecords(villageId, '?from=2000-01-01&to=2010-01-01');

    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].referenceDate).toBe('2007-12-01');
  });

  it('returns an empty page when nothing matches (200)', async () => {
    const res = await listRecords(villageId, '?from=2008-01-01&to=2016-12-31');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.pagination.total).toBe(0);
  });

  it('paginates with page and limit (200)', async () => {
    const res = await listRecords(villageId, '?limit=2&page=2');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].referenceDate).toBe('2017-10-01');
    expect(res.body.pagination).toEqual({
      page: 2,
      limit: 2,
      total: 3,
      totalPages: 2,
    });
  });

  it('accepts the maximum limit of 100 (200)', async () => {
    const res = await listRecords(villageId, '?limit=100');
    expect(res.status).toBe(200);
  });

  it.each([
    'limit=0',
    'limit=101',
    'limit=abc',
    'page=0',
    'page=-1',
    'order=sideways',
    'from=2000',
    'to=not-a-date',
    'from=2020-01-01&to=2010-01-01',
    'foo=1',
  ])('rejects the invalid query "%s" (400)', async (query) => {
    const res = await listRecords(villageId, `?${query}`);

    expectError(res, 400, 'VALIDATION_FAILED');
    expect(res.body.message).toBe('Invalid query parameters');
  });

  it('returns an empty history for a village without records (200)', async () => {
    const res = await listRecords(otherVillageId);

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.pagination.total).toBe(0);
  });

  it('returns the latest record (200)', async () => {
    const res = await request(app).get(populationUrl(villageId, '/latest'));

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ id: records[2].id, population: 750 });
  });

  it('returns 404 for "latest" when the village has no records', async () => {
    const res = await request(app).get(
      populationUrl(otherVillageId, '/latest')
    );
    expectError(res, 404, 'POPULATION_RECORD_NOT_FOUND');
  });

  it('returns a single record by id (200)', async () => {
    const res = await getRecord(villageId, records[1].id);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ id: records[1].id, population: 600 });
  });

  it('returns 404 for a record that does not exist', async () => {
    expectError(
      await getRecord(villageId, MISSING),
      404,
      'POPULATION_RECORD_NOT_FOUND'
    );
  });

  it('does not leak a record through another village (404)', async () => {
    const res = await getRecord(otherVillageId, records[0].id);
    expectError(res, 404, 'POPULATION_RECORD_NOT_FOUND');
  });

  it('returns 400 for a record id that is not a number', async () => {
    const res = await getRecord(villageId, 'abc');

    expectError(res, 400, 'VALIDATION_FAILED');
    expect(res.body.message).toBe('Invalid path parameters');
  });

  it.each([
    ['the history', (id) => populationUrl(id)],
    ['latest', (id) => populationUrl(id, '/latest')],
    ['a record', (id) => populationUrl(id, '/1')],
  ])(
    'returns 404 for %s of a village that does not exist',
    async (label, build) => {
      const res = await request(app).get(build(MISSING));
      expectError(res, 404, 'VILLAGE_NOT_FOUND');
    }
  );
});

describe('Population: update (admin)', () => {
  let villageId;
  let records;

  beforeEach(() => {
    ({ villageId, records } = seedVillage([
      { population: 500, referenceDate: '1997-12-01' },
      {
        population: 600,
        referenceDate: '2007-12-01',
        datePrecision: 'year',
        notes: 'initial',
      },
      { population: 750, referenceDate: '2017-10-01' },
    ]));
  });

  const update = (
    body,
    id = records[1].id,
    village = villageId,
    token = adminToken
  ) => authed('put', populationUrl(village, `/${id}`), token).send(body);

  it('updates the population (200)', async () => {
    const res = await update({ population: 620 });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Population record updated successfully');
    expect(res.body.data).toMatchObject({
      id: records[1].id,
      population: 620,
      referenceDate: '2007-12-01',
    });

    const stored = await getRecord(villageId, records[1].id);
    expect(stored.body.data.population).toBe(620);
  });

  it('does NOT reset fields that were not sent (200)', async () => {
    const res = await update({ population: 620 });

    expect(res.body.data.datePrecision).toBe('year');
    expect(res.body.data.notes).toBe('initial');
    expect(res.body.data.source).toBe('PCBS census');
  });

  it('updates several fields at once (200)', async () => {
    const res = await update({
      population: 610,
      source: 'Municipality',
      sourceReference: 'Doc 7',
    });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      population: 610,
      source: 'Municipality',
      sourceReference: 'Doc 7',
    });
  });

  it('clears notes when an empty string is sent (200)', async () => {
    const res = await update({ notes: '' });

    expect(res.status).toBe(200);
    expect(res.body.data.notes).toBe('');
  });

  it('can move the record to a free date (200)', async () => {
    const res = await update({ referenceDate: '2008-01-01' });

    expect(res.status).toBe(200);
    expect(res.body.data.referenceDate).toBe('2008-01-01');
  });

  it('keeping its own date is not a duplicate (200)', async () => {
    const res = await update({ referenceDate: '2007-12-01', population: 605 });
    expect(res.status).toBe(200);
  });

  it('rejects moving onto the date of another record (409)', async () => {
    const res = await update({ referenceDate: '1997-12-01' });

    expectError(res, 409, 'POPULATION_RECORD_ALREADY_EXISTS');
    const stored = await getRecord(villageId, records[1].id);
    expect(stored.body.data.referenceDate).toBe('2007-12-01');
  });

  it('accepts exactly 4x the closest record and rejects above it', async () => {
    const limit = await update({ population: 2000 });
    expect(limit.status).toBe(200);

    const over = await update({ population: 2001 });
    expectError(over, 400, 'POPULATION_INCONSISTENT');
  });

  it('rejects an implausible value against BOTH neighbours (400)', async () => {
    const res = await update({ population: 9000 });

    expectError(res, 400, 'POPULATION_INCONSISTENT');
    expect(res.body.errors).toHaveLength(2);

    const stored = await getRecord(villageId, records[1].id);
    expect(stored.body.data.population).toBe(600);
  });

  it.each([
    ['an empty body', {}, 'At least one field is required'],
    ['an unknown field', { foo: 1 }, undefined],
    ['villageId in the body', { villageId: 5 }, undefined],
    ['a future date', { referenceDate: '2099-01-01' }, undefined],
    ['a negative population', { population: -1 }, undefined],
    ['an invalid datePrecision', { datePrecision: 'month' }, undefined],
  ])('rejects %s (400)', async (label, body, message) => {
    const res = await update(body);

    expectError(res, 400, 'VALIDATION_FAILED');
    if (message) expect(res.body.errors[0].message).toBe(message);
  });

  it('returns 404 for a record that does not exist', async () => {
    expectError(
      await update({ population: 5 }, MISSING),
      404,
      'POPULATION_RECORD_NOT_FOUND'
    );
  });

  it('returns 404 for a record of another village', async () => {
    const other = seedVillage();
    const res = await update({ population: 5 }, records[0].id, other.villageId);

    expectError(res, 404, 'POPULATION_RECORD_NOT_FOUND');
  });

  it('returns 404 for a village that does not exist', async () => {
    expectError(
      await update({ population: 5 }, records[0].id, MISSING),
      404,
      'VILLAGE_NOT_FOUND'
    );
  });

  it('returns 400 for a record id that is not a number', async () => {
    const res = await update({ population: 5 }, 'abc');
    expectError(res, 400, 'VALIDATION_FAILED');
  });

  it('writes the old and new values to the history (200)', async () => {
    await update({ population: 620 });
    const row = historyRows(villageId).find((item) => item.action === 'update');

    expect(row).toMatchObject({
      decision: 'approved',
      reviewNote: 'Direct admin change',
      populationRecordId: records[1].id,
      reviewedBy: adminId,
    });
    expect(row.previousData.population).toBe(600);
    expect(row.requestedData.population).toBe(620);
  });
});

describe('Population: delete (admin)', () => {
  let villageId;
  let records;

  beforeEach(() => {
    ({ villageId, records } = seedVillage(THREE));
  });

  const remove = (id, village = villageId) =>
    authed('delete', populationUrl(village, `/${id}`), adminToken);

  it('deletes a record and returns it (200)', async () => {
    const res = await remove(records[1].id);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Population record deleted successfully');
    expect(res.body.data).toMatchObject({ id: records[1].id, population: 600 });

    expectError(
      await getRecord(villageId, records[1].id),
      404,
      'POPULATION_RECORD_NOT_FOUND'
    );
    const list = await listRecords(villageId);
    expect(list.body.pagination.total).toBe(2);
  });

  it('a second delete of the same record is a 404', async () => {
    await remove(records[1].id);
    expectError(
      await remove(records[1].id),
      404,
      'POPULATION_RECORD_NOT_FOUND'
    );
  });

  it('deleting the newest record makes the previous one the latest (200)', async () => {
    await remove(records[2].id);
    const res = await request(app).get(populationUrl(villageId, '/latest'));

    expect(res.body.data.id).toBe(records[1].id);
  });

  it('deleting every record leaves an empty history (200)', async () => {
    for (const record of records) {
      expect((await remove(record.id)).status).toBe(200);
    }

    const list = await listRecords(villageId);
    expect(list.body.pagination.total).toBe(0);
    expectError(
      await request(app).get(populationUrl(villageId, '/latest')),
      404,
      'POPULATION_RECORD_NOT_FOUND'
    );
  });

  it('returns 404 for a record of another village and keeps it', async () => {
    const other = seedVillage();
    expectError(
      await remove(records[0].id, other.villageId),
      404,
      'POPULATION_RECORD_NOT_FOUND'
    );

    expect((await getRecord(villageId, records[0].id)).status).toBe(200);
  });

  it('returns 404 for a village that does not exist', async () => {
    expectError(await remove(records[0].id, MISSING), 404, 'VILLAGE_NOT_FOUND');
  });

  it('returns 400 for a record id that is not a number', async () => {
    expectError(await remove('abc'), 400, 'VALIDATION_FAILED');
  });

  it('writes the deleted record to the history (200)', async () => {
    await remove(records[2].id);
    const row = historyRows(villageId).find((item) => item.action === 'delete');

    expect(row).toMatchObject({
      decision: 'approved',
      reviewNote: 'Direct admin change',
      populationRecordId: records[2].id,
      requestedData: null,
    });
    expect(row.previousData.population).toBe(750);
  });
});

describe('Population: requests (user)', () => {
  let villageId;
  let records;

  beforeEach(() => {
    ({ villageId, records } = seedVillage(THREE));
  });

  const createBody = (overrides = {}) => ({
    action: 'create',
    villageId,
    data: {
      population: 800,
      referenceDate: '2020-01-01',
      source: 'Municipality estimate',
      ...overrides,
    },
  });

  it('submits a create request (201)', async () => {
    const res = await submit(createBody());

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe(
      'Population request submitted and waiting for admin review'
    );
    expect(res.body.data).toMatchObject({
      action: 'create',
      villageId,
      populationRecordId: null,
      population: 800,
      referenceDate: '2020-01-01',
      source: 'Municipality estimate',
      requestedBy: userId,
    });
  });

  it('does not change the real records until an admin approves (201)', async () => {
    await submit(createBody());

    const list = await listRecords(villageId);
    expect(list.body.pagination.total).toBe(3);
  });

  it('submits an update request (201)', async () => {
    const res = await submit({
      action: 'update',
      villageId,
      populationRecordId: records[2].id,
      data: { population: 760 },
    });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      action: 'update',
      populationRecordId: records[2].id,
      population: 760,
    });
  });

  it('submits a delete request (201)', async () => {
    const res = await submit({
      action: 'delete',
      villageId,
      populationRecordId: records[0].id,
    });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      action: 'delete',
      populationRecordId: records[0].id,
    });
  });

  it('rejects a request without a token (401)', async () => {
    const res = await request(app).post(REQUESTS).send(createBody());
    expectError(res, 401, 'AUTH_TOKEN_REQUIRED');
  });

  describe('duplicates and conflicts', () => {
    it('rejects the same create request twice (409)', async () => {
      await submit(createBody());
      expectError(
        await submit(createBody()),
        409,
        'POPULATION_REQUEST_ALREADY_PENDING'
      );
    });

    it('allows a second create request for a different date (201)', async () => {
      await submit(createBody());
      const res = await submit(
        createBody({ referenceDate: '2021-01-01', population: 810 })
      );
      expect(res.status).toBe(201);
    });

    it('rejects the same update request twice (409)', async () => {
      const body = {
        action: 'update',
        villageId,
        populationRecordId: records[2].id,
        data: { population: 760 },
      };
      await submit(body);
      expectError(
        await submit(body),
        409,
        'POPULATION_REQUEST_ALREADY_PENDING'
      );
    });

    it('rejects the same delete request twice (409)', async () => {
      const body = {
        action: 'delete',
        villageId,
        populationRecordId: records[0].id,
      };
      await submit(body);
      expectError(
        await submit(body),
        409,
        'POPULATION_REQUEST_ALREADY_PENDING'
      );
    });

    it('rejects a create on a date that already has a record (409)', async () => {
      const res = await submit(createBody({ referenceDate: '1997-12-01' }));
      expectError(res, 409, 'POPULATION_RECORD_ALREADY_EXISTS');
    });

    it('rejects an implausible value (400)', async () => {
      const res = await submit(
        createBody({ population: 9000, referenceDate: '2021-01-01' })
      );
      expectError(res, 400, 'POPULATION_INCONSISTENT');
    });

    it('returns 404 for a village that does not exist', async () => {
      const res = await submit({ ...createBody(), villageId: MISSING });
      expectError(res, 404, 'VILLAGE_NOT_FOUND');
    });

    it('returns 404 when updating a record that does not exist', async () => {
      const res = await submit({
        action: 'update',
        villageId,
        populationRecordId: MISSING,
        data: { population: 5 },
      });
      expectError(res, 404, 'POPULATION_RECORD_NOT_FOUND');
    });

    it('returns 404 when the record belongs to another village', async () => {
      const other = seedVillage();
      const res = await submit({
        action: 'delete',
        villageId: other.villageId,
        populationRecordId: records[0].id,
      });
      expectError(res, 404, 'POPULATION_RECORD_NOT_FOUND');
    });
  });

  describe('validation (400)', () => {
    it.each([
      ['an unknown action', { action: 'remove', villageId: 1 }, undefined],
      ['an empty body', {}, undefined],
      [
        'an update without populationRecordId',
        { action: 'update', villageId: 1, data: { population: 5 } },
        'populationRecordId',
      ],
      [
        'a delete without populationRecordId',
        { action: 'delete', villageId: 1 },
        'populationRecordId',
      ],
      ['a create without data', { action: 'create', villageId: 1 }, 'data'],
      [
        'an update with empty data',
        { action: 'update', villageId: 1, populationRecordId: 1, data: {} },
        'data',
      ],
      [
        'a create with a future date',
        {
          action: 'create',
          villageId: 1,
          data: { population: 5, referenceDate: '2099-01-01', source: 'PCBS' },
        },
        'data.referenceDate',
      ],
      [
        'a create with a negative population',
        {
          action: 'create',
          villageId: 1,
          data: { population: -5, referenceDate: '2000-01-01', source: 'PCBS' },
        },
        'data.population',
      ],
      [
        'a village id of 0',
        {
          action: 'create',
          villageId: 0,
          data: { population: 5, referenceDate: '2000-01-01', source: 'PCBS' },
        },
        'villageId',
      ],
    ])('rejects %s', async (label, body, field) => {
      const res = await submit(body);

      expectError(res, 400, 'VALIDATION_FAILED');
      if (field) expect(fieldsOf(res)).toContain(field);
    });
  });

  describe('listing', () => {
    it('shows a user their own requests only (200)', async () => {
      const mine = await submit(createBody());
      const theirs = await submit(
        createBody({ referenceDate: '2021-01-01', population: 810 }),
        adminToken
      );
      expect(theirs.status).toBe(201);

      const res = await authed('get', `${REQUESTS}/mine`, userToken);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const ids = res.body.data.map((row) => row.id);
      expect(ids).toContain(mine.body.data.id);
      expect(ids).not.toContain(theirs.body.data.id);
      expect(res.body.data.every((row) => row.requestedBy === userId)).toBe(
        true
      );
    });

    it('requires a token for "mine" (401)', async () => {
      expectError(
        await request(app).get(`${REQUESTS}/mine`),
        401,
        'AUTH_TOKEN_REQUIRED'
      );
    });

    it('forbids a normal user from listing the pending requests (403)', async () => {
      expectError(await authed('get', REQUESTS, userToken), 403, 'FORBIDDEN');
    });

    it('requires a token to list the pending requests (401)', async () => {
      expectError(await request(app).get(REQUESTS), 401, 'AUTH_TOKEN_REQUIRED');
    });

    it('lets an admin see the pending requests (200)', async () => {
      const id = await submitOk(createBody());
      expect(await pendingIds()).toContain(id);
    });
  });
});

describe('Population: review (admin)', () => {
  let villageId;
  let records;

  beforeEach(() => {
    ({ villageId, records } = seedVillage(THREE));
  });

  const createBody = (overrides = {}) => ({
    action: 'create',
    villageId,
    data: {
      population: 800,
      referenceDate: '2020-01-01',
      source: 'Municipality estimate',
      ...overrides,
    },
  });

  describe('approve', () => {
    it('approves a create request and applies it (200)', async () => {
      const id = await submitOk(createBody());
      const res = await review(id, 'approve', { reviewNote: 'verified' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Population request approved and applied');
      expect(res.body.data.decision).toBe('approved');
      expect(res.body.data.record).toMatchObject({
        villageId,
        population: 800,
        referenceDate: '2020-01-01',
        createdBy: userId,
      });

      const list = await listRecords(villageId);
      expect(list.body.pagination.total).toBe(4);
      expect(await pendingIds()).not.toContain(id);
    });

    it('writes the approved request to the history (200)', async () => {
      const id = await submitOk(createBody());
      const res = await review(id, 'approve', { reviewNote: 'verified' });
      const row = historyRows(villageId).find(
        (item) => item.decision === 'approved' && item.requestedBy === userId
      );

      expect(row).toMatchObject({
        action: 'create',
        reviewNote: 'verified',
        reviewedBy: adminId,
        populationRecordId: res.body.data.record.id,
      });
      expect(row.requestedData.population).toBe(800);
    });

    it('approves an update request (200)', async () => {
      const id = await submitOk({
        action: 'update',
        villageId,
        populationRecordId: records[2].id,
        data: { population: 760 },
      });
      const res = await review(id, 'approve');

      expect(res.status).toBe(200);
      expect(res.body.data.record.population).toBe(760);
      expect(
        (await getRecord(villageId, records[2].id)).body.data.population
      ).toBe(760);

      const row = historyRows(villageId).find(
        (item) => item.action === 'update'
      );
      expect(row.previousData.population).toBe(750);
    });

    it('approves a delete request (200)', async () => {
      const id = await submitOk({
        action: 'delete',
        villageId,
        populationRecordId: records[0].id,
      });
      const res = await review(id, 'approve');

      expect(res.status).toBe(200);
      expect(res.body.data.record).toMatchObject({ id: records[0].id });
      expectError(
        await getRecord(villageId, records[0].id),
        404,
        'POPULATION_RECORD_NOT_FOUND'
      );
    });

    it('works without a review note and stores null (200)', async () => {
      const id = await submitOk(createBody());
      const res = await review(id, 'approve', {});

      expect(res.status).toBe(200);
      const row = historyRows(villageId).find(
        (item) => item.decision === 'approved' && item.requestedBy === userId
      );
      expect(row.reviewNote).toBeNull();
    });

    it('cannot approve the same request twice (400)', async () => {
      const id = await submitOk(createBody());
      await review(id, 'approve');

      expectError(await review(id, 'approve'), 400, 'REQUEST_NOT_FOUND');
      expect((await listRecords(villageId)).body.pagination.total).toBe(4);
    });
  });

  describe('reject', () => {
    it('rejects a request and changes nothing (200)', async () => {
      const id = await submitOk(createBody());
      const res = await review(id, 'reject', {
        reviewNote: 'not enough evidence',
      });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('Population request rejected');
      expect(res.body.data).toMatchObject({
        decision: 'rejected',
        record: null,
      });
      expect((await listRecords(villageId)).body.pagination.total).toBe(3);
      expect(await pendingIds()).not.toContain(id);
    });

    it('writes the rejection and the reason to the history (200)', async () => {
      const id = await submitOk(createBody());
      await review(id, 'reject', { reviewNote: 'not enough evidence' });
      const row = historyRows(villageId).find(
        (item) => item.decision === 'rejected'
      );

      expect(row).toMatchObject({
        action: 'create',
        reviewNote: 'not enough evidence',
        reviewedBy: adminId,
        requestedBy: userId,
      });
    });

    it('keeps the record when a delete request is rejected (200)', async () => {
      const id = await submitOk({
        action: 'delete',
        villageId,
        populationRecordId: records[0].id,
      });
      await review(id, 'reject');

      expect((await getRecord(villageId, records[0].id)).status).toBe(200);
    });

    it('a rejected request can be submitted again (201)', async () => {
      const id = await submitOk(createBody());
      await review(id, 'reject');

      expect((await submit(createBody())).status).toBe(201);
    });
  });

  describe('validation and permissions', () => {
    it('rejects a review note above 500 characters and keeps the request pending (400)', async () => {
      const id = await submitOk(createBody());
      const res = await review(id, 'approve', { reviewNote: 'a'.repeat(501) });

      expectError(res, 400, 'VALIDATION_FAILED');
      expect(await pendingIds()).toContain(id);
      expect((await review(id, 'approve')).status).toBe(200);
    });

    it.each(['abc', '0', '-3'])(
      'rejects the request id "%s" (400)',
      async (id) => {
        const res = await review(id, 'approve');

        expectError(res, 400, 'VALIDATION_FAILED');
        expect(res.body.message).toBe('Invalid path parameters');
      }
    );

    it('returns REQUEST_NOT_FOUND for an unknown request (400)', async () => {
      expectError(await review(MISSING, 'approve'), 400, 'REQUEST_NOT_FOUND');
      expectError(await review(MISSING, 'reject'), 400, 'REQUEST_NOT_FOUND');
    });

    it.each(['approve', 'reject'])(
      'forbids a normal user from using %s (403)',
      async (decision) => {
        const id = await submitOk(createBody());

        expectError(
          await review(id, decision, {}, userToken),
          403,
          'FORBIDDEN'
        );
        expect(await pendingIds()).toContain(id);
      }
    );

    it.each(['approve', 'reject'])(
      'requires a token to %s (401)',
      async (decision) => {
        const id = await submitOk(createBody());
        const res = await request(app)
          .patch(`${REQUESTS}/${id}/${decision}`)
          .send({});

        expectError(res, 401, 'AUTH_TOKEN_REQUIRED');
      }
    );
  });

  describe('the situation is checked again on approval', () => {
    it('refuses when a record for that date was added meanwhile (409)', async () => {
      const id = await submitOk(
        createBody({ referenceDate: '2012-06-01', population: 700 })
      );
      const direct = await createAsAdmin(
        villageId,
        newRecord({ referenceDate: '2012-06-01', population: 700 })
      );
      expect(direct.status).toBe(201);

      expectError(
        await review(id, 'approve'),
        409,
        'POPULATION_RECORD_ALREADY_EXISTS'
      );

      // nothing was applied or written, and the request is still waiting
      expect((await listRecords(villageId)).body.pagination.total).toBe(4);
      expect(await pendingIds()).toContain(id);
      expect(
        historyRows(villageId).filter((row) => row.requestedBy === userId)
      ).toHaveLength(0);

      // the admin can still reject it afterwards
      expect((await review(id, 'reject')).status).toBe(200);
    });

    it('removes a pending update request automatically when its record is deleted', async () => {
      const id = await submitOk({
        action: 'update',
        villageId,
        populationRecordId: records[1].id,
        data: { population: 620 },
      });
      const removal = await authed(
        'delete',
        populationUrl(villageId, `/${records[1].id}`),
        adminToken
      );
      expect(removal.status).toBe(200);

      expect(await pendingIds()).not.toContain(id);
      expectError(await review(id, 'approve'), 400, 'REQUEST_NOT_FOUND');
      expect((await listRecords(villageId)).body.pagination.total).toBe(2);
    });

    it('removes a pending delete request automatically when its record is deleted', async () => {
      const id = await submitOk({
        action: 'delete',
        villageId,
        populationRecordId: records[0].id,
      });
      await authed(
        'delete',
        populationUrl(villageId, `/${records[0].id}`),
        adminToken
      );

      expect(await pendingIds()).not.toContain(id);
      expectError(await review(id, 'approve'), 400, 'REQUEST_NOT_FOUND');
    });

    it('refuses a value that became inconsistent meanwhile (400)', async () => {
      const { villageId: other } = seedVillage([
        { population: 400, referenceDate: '2010-01-01' },
      ]);

      // 1000 vs 400 is 2.5x, so the request is accepted
      const id = await submitOk({
        action: 'create',
        villageId: other,
        data: {
          population: 1000,
          referenceDate: '2020-01-01',
          source: 'Municipality',
        },
      });

      // the admin adds a closer record: 100 in 2015 (exactly 1/4 of 400, allowed)
      const direct = await createAsAdmin(
        other,
        newRecord({ population: 100, referenceDate: '2015-01-01' })
      );
      expect(direct.status).toBe(201);

      // now 1000 vs 100 is 10x
      expectError(await review(id, 'approve'), 400, 'POPULATION_INCONSISTENT');
      expect(await pendingIds()).toContain(id);
    });
  });
});

describe('Population Repository: missing records', () => {
  it('returns undefined when updating a record that does not exist', () => {
    const result = recordRepository.updateRecord(
      MISSING,
      { population: 700 },
      adminId
    );

    expect(result).toBeUndefined();
  });

  it('returns undefined when deleting a record that does not exist', () => {
    const result = recordRepository.deleteRecord(MISSING, adminId);

    expect(result).toBeUndefined();
  });
});
