
const request = require('supertest');
const app = require('../app');
const {
  createAdminToken,
  createUserToken,
} = require('./helpers');

let adminToken;
let userToken;
let villageId;
let requestId;

const auth = (token) => ({
  Authorization: `Bearer ${token}`,
});

beforeAll(async () => {
  adminToken = await createAdminToken();
  userToken = await createUserToken();

  const village = await request(app)
    .post('/api/v1/villages')
    .set(auth(adminToken))
    .send({
      currentName: 'Neighbor Request Test Village',
      englishName: 'Neighbor Request Test Village',
      governorate: 'Nablus',
    });

  expect(village.status).toBe(201);
  villageId = village.body.id;
});

describe('Neighboring Location Requests', () => {
  it('rejects submission without authentication', async () => {
    const res = await request(app)
      .post('/api/v1/neighboring-location-requests')
      .send({
        action: 'create',
        villageId,
        data: {
          neighborName: 'Nearby Town',
        },
      });

    expect(res.status).toBe(401);
  });

  it('allows a user to submit a neighboring location request', async () => {
    const res = await request(app)
      .post('/api/v1/neighboring-location-requests')
      .set(auth(userToken))
      .send({
        action: 'create',
        villageId,
        data: {
          neighborName: 'Nearby Town',
          neighborType: 'town',
          direction: 'north',
          distanceKm: 5.5,
          sourceInfo: 'Verified map reference',
        },
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);

    requestId = res.body.data.id;
  });

  it('allows a user to view their own requests', async () => {
    const res = await request(app)
      .get('/api/v1/neighboring-location-requests/mine')
      .set(auth(userToken));

    expect(res.status).toBe(200);
    expect(
      res.body.data.some((item) => item.id === requestId)
    ).toBe(true);
  });

  it('prevents a normal user from listing pending requests', async () => {
    const res = await request(app)
      .get('/api/v1/neighboring-location-requests')
      .set(auth(userToken));

    expect(res.status).toBe(403);
  });

  it('allows Admin to list pending requests', async () => {
    const res = await request(app)
      .get('/api/v1/neighboring-location-requests')
      .set(auth(adminToken));

    expect(res.status).toBe(200);
    expect(
      res.body.data.some((item) => item.id === requestId)
    ).toBe(true);
  });

  it('prevents a normal user from approving requests', async () => {
    const res = await request(app)
      .patch(
        `/api/v1/neighboring-location-requests/${requestId}/approve`
      )
      .set(auth(userToken))
      .send({ reviewNote: 'Verified' });

    expect(res.status).toBe(403);
  });

  it('allows Admin to approve a neighboring location request', async () => {
    const res = await request(app)
      .patch(
        `/api/v1/neighboring-location-requests/${requestId}/approve`
      )
      .set(auth(adminToken))
      .send({ reviewNote: 'Neighbor verified' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const neighbors = await request(app)
      .get(`/api/v1/villages/${villageId}/neighboring-locations`);

    expect(neighbors.status).toBe(200);

    const list = neighbors.body.data || neighbors.body;

    expect(
      list.some((item) => item.neighborName === 'Nearby Town')
    ).toBe(true);
  });
});
