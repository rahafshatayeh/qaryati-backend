
const request = require('supertest');
const app = require('../app');
const { createAdminToken, createUserToken } = require('./helpers');

let adminToken;
let userToken;
let villageId;
let activityId;

const auth = (token) => ({ Authorization: `Bearer ${token}` });

const activity = (overrides = {}) => ({
  name: 'Traditional Pottery',
  category: 'CRAFT',
  ...overrides,
});

const createActivity = (body) =>
  request(app)
    .post('/api/v1/admin/economic-activities')
    .set(auth(adminToken))
    .send(body);

const villageActivitiesUrl = () =>
  `/api/v1/villages/${villageId}/economic-activities`;

const linkActivityUrl = (id = activityId) =>
  `/api/v1/admin/villages/${villageId}/economic-activities/${id}`;

beforeAll(async () => {
  adminToken = await createAdminToken();
  userToken = await createUserToken();

  const res = await request(app)
    .post('/api/v1/villages')
    .set(auth(adminToken))
    .send({
      currentName: 'Economy Test Village',
      governorate: 'Nablus',
    });

  villageId = res.body.id;
});

describe('Economy: admin create activities', () => {
  it('creates an economic activity (201)', async () => {
    const res = await createActivity(activity());

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('Traditional Pottery');
    expect(res.body.data.category).toBe('CRAFT');

    activityId = res.body.data.id;
  });

  it('rejects without a token (401)', async () => {
    const res = await request(app)
      .post('/api/v1/admin/economic-activities')
      .send(activity({ name: 'Olive Soap' }));

    expect(res.status).toBe(401);
  });

  it('forbids a normal user (403)', async () => {
    const res = await request(app)
      .post('/api/v1/admin/economic-activities')
      .set(auth(userToken))
      .send(activity({ name: 'Olive Soap' }));

    expect(res.status).toBe(403);
  });

  it('rejects a missing name (400)', async () => {
    const res = await createActivity({ category: 'CRAFT' });

    expect(res.status).toBe(400);
  });

  it('rejects an empty name (400)', async () => {
    const res = await createActivity(activity({ name: '' }));

    expect(res.status).toBe(400);
  });

  it('rejects a name longer than 100 characters (400)', async () => {
    const res = await createActivity(
      activity({ name: 'A'.repeat(101) })
    );

    expect(res.status).toBe(400);
  });

  it('rejects a missing category (400)', async () => {
    const res = await createActivity({
      name: 'Olive Soap',
    });

    expect(res.status).toBe(400);
  });

  it('rejects an invalid category (400)', async () => {
    const res = await createActivity(
      activity({ category: 'FARMING' })
    );

    expect(res.status).toBe(400);
  });

  it('rejects a duplicate activity name (409)', async () => {
    const res = await createActivity(activity());

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ACTIVITY_ALREADY_EXISTS');
  });
});

describe('Economy: read activities', () => {
  it('lists activities without a token (200)', async () => {
    const res = await request(app).get('/api/v1/economic-activities');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: activityId,
          name: 'Traditional Pottery',
        }),
      ])
    );
  });

  it('gets an activity by id (200)', async () => {
    const res = await request(app).get(
      `/api/v1/economic-activities/${activityId}`
    );

    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('Traditional Pottery');
  });

  it('returns 404 for a missing activity', async () => {
    const res = await request(app).get(
      '/api/v1/economic-activities/99999'
    );

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('ACTIVITY_NOT_FOUND');
  });

  it('rejects an invalid activity id (400)', async () => {
    const res = await request(app).get(
      '/api/v1/economic-activities/abc'
    );

    expect(res.status).toBe(400);
  });

  it('rejects a negative activity id (400)', async () => {
    const res = await request(app).get(
      '/api/v1/economic-activities/-1'
    );

    expect(res.status).toBe(400);
  });

  it('returns an empty list for a village without activities', async () => {
    const res = await request(app).get(villageActivitiesUrl());

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });

  it('returns 404 for a missing village', async () => {
    const res = await request(app).get(
      '/api/v1/villages/99999/economic-activities'
    );

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('VILLAGE_NOT_FOUND');
  });
});

describe('Economy: link activities to villages', () => {
  it('links an activity to a village with description and source (201)', async () => {
    const res = await request(app)
      .post(linkActivityUrl())
      .set(auth(adminToken))
      .send({
        description: 'Traditional handmade pottery',
        source: 'Village records',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
  });

  it('lists activities linked to the village (200)', async () => {
    const res = await request(app).get(villageActivitiesUrl());

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'Traditional Pottery',
        }),
      ])
    );
  });

  it('rejects linking the same activity twice (409)', async () => {
    const res = await request(app)
      .post(linkActivityUrl())
      .set(auth(adminToken))
      .send({});

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VILLAGE_ACTIVITY_ALREADY_EXISTS');
  });

  it('rejects linking without a token (401)', async () => {
    const res = await request(app)
      .post(linkActivityUrl())
      .send({});

    expect(res.status).toBe(401);
  });

  it('forbids a normal user from linking activities (403)', async () => {
    const res = await request(app)
      .post(linkActivityUrl())
      .set(auth(userToken))
      .send({});

    expect(res.status).toBe(403);
  });

  it('rejects a description longer than 1000 characters (400)', async () => {
    const res = await request(app)
      .post(linkActivityUrl())
      .set(auth(adminToken))
      .send({ description: 'A'.repeat(1001) });

    expect(res.status).toBe(400);
  });

  it('rejects a source longer than 500 characters (400)', async () => {
    const res = await request(app)
      .post(linkActivityUrl())
      .set(auth(adminToken))
      .send({ source: 'A'.repeat(501) });

    expect(res.status).toBe(400);
  });

  it('returns 404 when linking a missing activity', async () => {
    const res = await request(app)
      .post(linkActivityUrl(99999))
      .set(auth(adminToken))
      .send({});

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('ACTIVITY_NOT_FOUND');
  });

  it('returns 404 when linking to a missing village', async () => {
    const res = await request(app)
      .post(
        `/api/v1/admin/villages/99999/economic-activities/${activityId}`
      )
      .set(auth(adminToken))
      .send({});

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('VILLAGE_NOT_FOUND');
  });
});

describe('Economy: remove activities from villages', () => {
  it('rejects removal without a token (401)', async () => {
    const res = await request(app).delete(linkActivityUrl());

    expect(res.status).toBe(401);
  });

  it('forbids a normal user from removing activities (403)', async () => {
    const res = await request(app)
      .delete(linkActivityUrl())
      .set(auth(userToken));

    expect(res.status).toBe(403);
  });

  it('removes an activity from a village (200)', async () => {
    const res = await request(app)
      .delete(linkActivityUrl())
      .set(auth(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('returns an empty village activity list after removal', async () => {
    const res = await request(app).get(villageActivitiesUrl());

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });

  it('returns 404 when removing a missing relation', async () => {
    const res = await request(app)
      .delete(linkActivityUrl())
      .set(auth(adminToken));

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('VILLAGE_ACTIVITY_NOT_FOUND');
  });
});
