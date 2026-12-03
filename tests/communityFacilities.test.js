const request = require('supertest');
const app = require('../app');
const { createAdminToken, createUserToken } = require('./helpers');
const communityFacilitiesRepository = require('../repositories/communityFacilitiesRepository');

let adminToken;
let userToken;
let villageId;
let facilityId;

const auth = (token) => ({ Authorization: `Bearer ${token}` });

const facilitiesUrl = () =>
  `/api/v1/villages/${villageId}/facilities`;

const facility = (overrides = {}) => ({
  villageId,
  name: 'Village School',
  type: 'school',
  ...overrides,
});

const createFacility = (body) =>
  request(app)
    .post('/api/v1/admin/facilities')
    .set(auth(adminToken))
    .send(body);

beforeAll(async () => {
  adminToken = await createAdminToken();
  userToken = await createUserToken();

  const res = await request(app)
    .post('/api/v1/villages')
    .set(auth(adminToken))
    .send({
      currentName: 'Facilities Test Village',
      governorate: 'Nablus',
    });

  villageId = res.body.id;
});

describe('Community facilities: admin create', () => {
  it('creates a facility (201)', async () => {
    const res = await createFacility(
      facility({
        description: 'Public school',
        source: 'Local survey',
      })
    );

    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe('Village School');
    expect(res.body.data.villageId).toBe(villageId);

    facilityId = res.body.data.id;
  });

  it('rejects without a token (401)', async () => {
    const res = await request(app)
      .post('/api/v1/admin/facilities')
      .send(facility({ name: 'No Token' }));

    expect(res.status).toBe(401);
  });

  it('forbids a normal user (403)', async () => {
    const res = await request(app)
      .post('/api/v1/admin/facilities')
      .set(auth(userToken))
      .send(facility({ name: 'User Facility' }));

    expect(res.status).toBe(403);
  });

  it('rejects a missing name (400)', async () => {
    const res = await createFacility({
      villageId,
      type: 'clinic',
    });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
  });

  it('rejects an empty type (400)', async () => {
    const res = await createFacility(
      facility({ name: 'Clinic', type: '' })
    );

    expect(res.status).toBe(400);
  });

  it('rejects a duplicate name (409)', async () => {
    const res = await createFacility(facility());

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('FACILITY_ALREADY_EXISTS');
  });

  it('returns 404 for a missing village', async () => {
    const res = await createFacility(
      facility({
        villageId: 99999,
        name: 'Orphan Facility',
      })
    );

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('VILLAGE_NOT_FOUND');
  });
});

describe('Community facilities: read', () => {
  beforeAll(async () => {
    await createFacility(
      facility({ name: 'Village Clinic', type: 'clinic' })
    );

    await createFacility(
      facility({ name: 'Community Library', type: 'library' })
    );
  });

  it('lists facilities without a token (200)', async () => {
    const res = await request(app).get(facilitiesUrl());

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(3);
    expect(res.body.total).toBe(3);
  });

  it('paginates facilities', async () => {
    const res = await request(app).get(
      `${facilitiesUrl()}?page=2&limit=2`
    );

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.totalPages).toBe(2);
  });

  it('filters facilities by type', async () => {
    const res = await request(app).get(
      `${facilitiesUrl()}?type=clinic`
    );

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].name).toBe('Village Clinic');
  });

  it('sorts facilities by name descending', async () => {
    const res = await request(app).get(
      `${facilitiesUrl()}?sortBy=name&order=desc`
    );

    expect(res.status).toBe(200);

    const names = res.body.data.map((f) => f.name);

    expect(names).toEqual([
      'Village School',
      'Village Clinic',
      'Community Library',
    ]);
  });

  it('rejects an invalid page (400)', async () => {
    const res = await request(app).get(
      `${facilitiesUrl()}?page=-1`
    );

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
  });

  it('rejects an invalid sort field (400)', async () => {
    const res = await request(app).get(
      `${facilitiesUrl()}?sortBy=invalid`
    );

    expect(res.status).toBe(400);
  });

  it('gets one facility (200)', async () => {
    const res = await request(app).get(
      `/api/v1/facilities/${facilityId}`
    );

    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('Village School');
  });

  it('returns 404 for a missing facility', async () => {
    const res = await request(app).get(
      '/api/v1/facilities/99999'
    );

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('FACILITY_NOT_FOUND');
  });

  it('returns 404 for a missing village', async () => {
    const res = await request(app).get(
      '/api/v1/villages/99999/facilities'
    );

    expect(res.status).toBe(404);
  });
});

describe('Community facilities: admin update and delete', () => {
  it('updates a facility (200)', async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/facilities/${facilityId}`)
      .set(auth(adminToken))
      .send({ description: 'Updated school description' });

    expect(res.status).toBe(200);
    expect(res.body.data.description).toBe(
      'Updated school description'
    );
  });

  it('rejects renaming to an existing name (409)', async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/facilities/${facilityId}`)
      .set(auth(adminToken))
      .send({ name: 'Village Clinic' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('FACILITY_ALREADY_EXISTS');
  });

  it('forbids a normal user from updating (403)', async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/facilities/${facilityId}`)
      .set(auth(userToken))
      .send({ name: 'Unauthorized Change' });

    expect(res.status).toBe(403);
  });

  it('returns 404 when updating a missing facility', async () => {
    const res = await request(app)
      .patch('/api/v1/admin/facilities/99999')
      .set(auth(adminToken))
      .send({ name: 'Missing Facility' });

    expect(res.status).toBe(404);
  });

  it('rejects an empty update (400)', async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/facilities/${facilityId}`)
      .set(auth(adminToken))
      .send({});

    expect(res.status).toBe(400);
  });

  it('forbids a normal user from deleting (403)', async () => {
    const res = await request(app)
      .delete(`/api/v1/admin/facilities/${facilityId}`)
      .set(auth(userToken));

    expect(res.status).toBe(403);
  });

  it('deletes a facility (200) and then returns 404', async () => {
    const del = await request(app)
      .delete(`/api/v1/admin/facilities/${facilityId}`)
      .set(auth(adminToken));

    expect(del.status).toBe(200);

    const get = await request(app).get(
      `/api/v1/facilities/${facilityId}`
    );

    expect(get.status).toBe(404);
  });
});

describe('Community facilities: database constraints', () => {
  it('rejects duplicate facility names in the same village at database level', () => {
    const data = facility({
      name: 'Database Constraint School',
    });

    const created =
      communityFacilitiesRepository.createFacility(data);

    expect(created.id).toBeDefined();

    expect(() =>
      communityFacilitiesRepository.createFacility(data)
    ).toThrow(/UNIQUE constraint failed/i);
  });

  it('allows the same facility name in different villages', async () => {
    const res = await request(app)
      .post('/api/v1/villages')
      .set(auth(adminToken))
      .send({
        currentName: 'Second Facilities Test Village',
        governorate: 'Nablus',
      });

    expect(res.status).toBe(201);

    const secondVillageId = res.body.id;

    expect(secondVillageId).toBeDefined();
    expect(secondVillageId).not.toBe(villageId);

    const firstFacility =
      communityFacilitiesRepository.createFacility(
        facility({
          name: 'Shared Facility Name',
        })
      );

    const secondFacility =
      communityFacilitiesRepository.createFacility(
        facility({
          villageId: secondVillageId,
          name: 'Shared Facility Name',
        })
      );

    expect(firstFacility.name).toBe(secondFacility.name);
    expect(firstFacility.villageId).toBe(villageId);
    expect(secondFacility.villageId).toBe(secondVillageId);
    expect(firstFacility.id).not.toBe(secondFacility.id);
  });
});