const request = require('supertest');
const app = require('../app');
const {
  createAdminToken,
  createUserToken,
} = require('./helpers');

let adminToken;
let userToken;
let villageId;
let locationRequestId;

const auth = (token) => ({
  Authorization: `Bearer ${token}`,
});

const locationData = {
  latitude: 32.2211,
  longitude: 35.2544,
  coordinatesSource: 'Verified map reference',
  locationSummary: 'Located in the northern West Bank',
  terrain: 'Hilly',
  accessDescription: 'Accessible by the main road',
  elevationMeters: 550,
  landAreaDunums: 1200,
  measurementsSource: 'Documented reference',
};

beforeAll(async () => {
  adminToken = await createAdminToken();
  userToken = await createUserToken();

  const village = await request(app)
    .post('/api/v1/villages')
    .set(auth(adminToken))
    .send({
      currentName: 'Location Request Test Village',
      englishName: 'Location Request Test Village',
      governorate: 'Nablus',
    });

  expect(village.status).toBe(201);
  villageId = village.body.id;
});

describe('Village Location Requests', () => {
  it('rejects submission without authentication', async () => {
    const res = await request(app)
      .post('/api/v1/village-location-requests')
      .send({
        action: 'create',
        villageId,
        data: locationData,
      });

    expect(res.status).toBe(401);
  });

  it('allows a user to submit a location request', async () => {
    const res = await request(app)
      .post('/api/v1/village-location-requests')
      .set(auth(userToken))
      .send({
        action: 'create',
        villageId,
        data: locationData,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.action).toBe('create');

    locationRequestId = res.body.data.id;
  });

  it('allows the user to view their own requests', async () => {
    const res = await request(app)
      .get('/api/v1/village-location-requests/mine')
      .set(auth(userToken));

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(
      res.body.data.some((item) => item.id === locationRequestId)
    ).toBe(true);
  });

  it('prevents a normal user from listing pending requests', async () => {
    const res = await request(app)
      .get('/api/v1/village-location-requests')
      .set(auth(userToken));

    expect(res.status).toBe(403);
  });

  it('allows Admin to list pending requests', async () => {
    const res = await request(app)
      .get('/api/v1/village-location-requests')
      .set(auth(adminToken));

    expect(res.status).toBe(200);
    expect(
      res.body.data.some((item) => item.id === locationRequestId)
    ).toBe(true);
  });

  it('prevents a normal user from approving requests', async () => {
    const res = await request(app)
      .patch(
        `/api/v1/village-location-requests/${locationRequestId}/approve`
      )
      .set(auth(userToken))
      .send({ reviewNote: 'Verified' });

    expect(res.status).toBe(403);
  });

  it('allows Admin to approve a location request', async () => {
    const res = await request(app)
      .patch(
        `/api/v1/village-location-requests/${locationRequestId}/approve`
      )
      .set(auth(adminToken))
      .send({ reviewNote: 'Location verified' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const location = await request(app)
      .get(`/api/v1/villages/${villageId}/location`);

    expect(location.status).toBe(200);
    expect(location.body.data.latitude).toBe(locationData.latitude);
    expect(location.body.data.longitude).toBe(locationData.longitude);
  });
});