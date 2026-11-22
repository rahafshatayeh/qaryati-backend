
const request = require('supertest');
const app = require('../app');
const { createAdminToken, createUserToken } = require('./helpers');

let adminToken;
let userToken;
let villageId;
let cropId;

const auth = (token) => ({ Authorization: `Bearer ${token}` });

const crop = (overrides = {}) => ({
  name: 'Olives',
  ...overrides,
});

const createCrop = (body) =>
  request(app)
    .post('/api/v1/admin/crops')
    .set(auth(adminToken))
    .send(body);

const villageCropsUrl = () =>
  `/api/v1/villages/${villageId}/crops`;

const linkCropUrl = (id = cropId) =>
  `/api/v1/admin/villages/${villageId}/crops/${id}`;

beforeAll(async () => {
  adminToken = await createAdminToken();
  userToken = await createUserToken();

  const res = await request(app)
    .post('/api/v1/villages')
    .set(auth(adminToken))
    .send({
      currentName: 'Agriculture Test Village',
      governorate: 'Nablus',
    });

  villageId = res.body.id;
});

describe('Agriculture: admin create crops', () => {
  it('creates a crop (201)', async () => {
    const res = await createCrop(crop());

    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe('Olives');

    cropId = res.body.data.id;
  });

  it('rejects without a token (401)', async () => {
    const res = await request(app)
      .post('/api/v1/admin/crops')
      .send({ name: 'Wheat' });

    expect(res.status).toBe(401);
  });

  it('forbids a normal user (403)', async () => {
    const res = await request(app)
      .post('/api/v1/admin/crops')
      .set(auth(userToken))
      .send({ name: 'Wheat' });

    expect(res.status).toBe(403);
  });

  it('rejects a missing name (400)', async () => {
    const res = await createCrop({});

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
  });

  it('rejects an empty name (400)', async () => {
    const res = await createCrop({ name: '' });

    expect(res.status).toBe(400);
  });

  it('rejects a name longer than 100 characters (400)', async () => {
    const res = await createCrop({ name: 'A'.repeat(101) });

    expect(res.status).toBe(400);
  });

  it('rejects a duplicate crop name (409)', async () => {
    const res = await createCrop(crop());

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('CROP_ALREADY_EXISTS');
  });
});

describe('Agriculture: read crops', () => {
  it('lists crops without a token (200)', async () => {
    const res = await request(app).get('/api/v1/crops');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: cropId, name: 'Olives' }),
      ])
    );
  });

  it('gets one crop by id (200)', async () => {
    const res = await request(app).get(`/api/v1/crops/${cropId}`);

    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('Olives');
  });

  it('returns 404 for a missing crop', async () => {
    const res = await request(app).get('/api/v1/crops/99999');

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('CROP_NOT_FOUND');
  });

  it('rejects an invalid crop id (400)', async () => {
    const res = await request(app).get('/api/v1/crops/abc');

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_ID');
  });

  it('returns an empty list for a village without crops', async () => {
    const res = await request(app).get(villageCropsUrl());

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });

  it('returns 404 for a missing village', async () => {
    const res = await request(app).get(
      '/api/v1/villages/99999/crops'
    );

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('VILLAGE_NOT_FOUND');
  });
});

describe('Agriculture: link crops to villages', () => {
  it('links a crop to a village (201)', async () => {
    const res = await request(app)
      .post(linkCropUrl())
      .set(auth(adminToken));

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
  });

  it('lists crops linked to the village (200)', async () => {
    const res = await request(app).get(villageCropsUrl());

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'Olives' }),
      ])
    );
  });

  it('rejects linking the same crop twice (409)', async () => {
    const res = await request(app)
      .post(linkCropUrl())
      .set(auth(adminToken));

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VILLAGE_CROP_ALREADY_EXISTS');
  });

  it('rejects linking without a token (401)', async () => {
    const res = await request(app).post(linkCropUrl());

    expect(res.status).toBe(401);
  });

  it('forbids a normal user from linking crops (403)', async () => {
    const res = await request(app)
      .post(linkCropUrl())
      .set(auth(userToken));

    expect(res.status).toBe(403);
  });

  it('returns 404 when linking a missing crop', async () => {
    const res = await request(app)
      .post(linkCropUrl(99999))
      .set(auth(adminToken));

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('CROP_NOT_FOUND');
  });

  it('returns 404 when linking to a missing village', async () => {
    const res = await request(app)
      .post(`/api/v1/admin/villages/99999/crops/${cropId}`)
      .set(auth(adminToken));

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('VILLAGE_NOT_FOUND');
  });
});

describe('Agriculture: remove crops from villages', () => {
  it('forbids a normal user from removing crops (403)', async () => {
    const res = await request(app)
      .delete(linkCropUrl())
      .set(auth(userToken));

    expect(res.status).toBe(403);
  });

  it('removes a crop from a village (200)', async () => {
    const res = await request(app)
      .delete(linkCropUrl())
      .set(auth(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('returns an empty village crop list after removal', async () => {
    const res = await request(app).get(villageCropsUrl());

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });

  it('returns 404 when removing a missing relation', async () => {
    const res = await request(app)
      .delete(linkCropUrl())
      .set(auth(adminToken));

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('VILLAGE_CROP_NOT_FOUND');
  });
});
