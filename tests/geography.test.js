
const request = require('supertest');
const app = require('../app');
const { createAdminToken, createUserToken } = require('./helpers');

let adminToken;
let userToken;
let villageId;
let secondVillageId;
let neighboringLocationId;

const village = {
  currentName: 'Geography Test Village',
  englishName: 'GeoTest',
  governorate: 'Nablus',
};

const secondVillage = {
  currentName: 'Second Geography Village',
  englishName: 'GeoTest2',
  governorate: 'Nablus',
};

const locationData = {
  latitude: 32.2211,
  longitude: 35.2544,
  coordinatesSource: 'OpenStreetMap',
  locationSummary: 'Located near Nablus',
  terrain: 'Mountainous',
  accessDescription: 'Accessible by main road',
  elevationMeters: 550,
  landAreaDunums: 1200,
  measurementsSource: 'Official source',
};

const neighboringLocationData = {
  neighborName: 'Beit Furik',
  neighborType: 'Village',
  direction: 'east',
  distanceKm: 5.5,
  sourceInfo: 'Official geographic source',
};

beforeAll(async () => {
  adminToken = await createAdminToken();
  userToken = await createUserToken();

  const firstVillage = await request(app)
    .post('/api/v1/villages')
    .set('Authorization', `Bearer ${adminToken}`)
    .send(village);

  expect(firstVillage.status).toBe(201);
  villageId = firstVillage.body.id;

  const second = await request(app)
    .post('/api/v1/villages')
    .set('Authorization', `Bearer ${adminToken}`)
    .send(secondVillage);

  expect(second.status).toBe(201);
  secondVillageId = second.body.id;
});

describe('Geography: Village Location', () => {
  describe('Permissions', () => {
    it('rejects creating a location without authentication', async () => {
      const res = await request(app)
        .post(`/api/v1/villages/${villageId}/location`)
        .send(locationData);

      expect(res.status).toBe(401);
    });

    it('rejects creating a location by a normal user', async () => {
      const res = await request(app)
        .post(`/api/v1/villages/${villageId}/location`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(locationData);

      expect(res.status).toBe(403);
    });

    it('rejects updating a location without authentication', async () => {
      const res = await request(app)
        .put(`/api/v1/villages/${villageId}/location`)
        .send({ terrain: 'Hilly' });

      expect(res.status).toBe(401);
    });

    it('rejects deleting a location by a normal user', async () => {
      const res = await request(app)
        .delete(`/api/v1/villages/${villageId}/location`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(403);
    });
  });

  describe('Create Location', () => {
    it('creates a village location successfully', async () => {
      const res = await request(app)
        .post(`/api/v1/villages/${villageId}/location`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(locationData);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.villageId).toBe(villageId);
      expect(res.body.data.latitude).toBe(locationData.latitude);
      expect(res.body.data.longitude).toBe(locationData.longitude);
    });

    it('rejects creating a duplicate location', async () => {
      const res = await request(app)
        .post(`/api/v1/villages/${villageId}/location`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(locationData);

      expect(res.status).toBe(409);
      expect(res.body.code).toBe('VILLAGE_LOCATION_ALREADY_EXISTS');
    });

    it('rejects invalid latitude', async () => {
      const res = await request(app)
        .post(`/api/v1/villages/${secondVillageId}/location`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...locationData,
          latitude: 100,
        });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_FAILED');
    });

    it('rejects invalid longitude', async () => {
      const res = await request(app)
        .post(`/api/v1/villages/${secondVillageId}/location`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...locationData,
          longitude: 200,
        });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_FAILED');
    });

    it('rejects missing required fields', async () => {
      const res = await request(app)
        .post(`/api/v1/villages/${secondVillageId}/location`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          latitude: 32.2,
          longitude: 35.2,
        });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_FAILED');
    });

    it('rejects creating a location for a nonexistent village', async () => {
      const res = await request(app)
        .post('/api/v1/villages/99999/location')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(locationData);

      expect(res.status).toBe(404);
      expect(res.body.code).toBe('VILLAGE_NOT_FOUND');
    });
  });

  describe('Get Location', () => {
    it('gets the complete village location', async () => {
      const res = await request(app).get(
        `/api/v1/villages/${villageId}/location`
      );

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.latitude).toBe(locationData.latitude);
      expect(res.body.data.longitude).toBe(locationData.longitude);
    });

    it('gets village coordinates', async () => {
      const res = await request(app).get(
        `/api/v1/villages/${villageId}/location/coordinates`
      );

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual({
        latitude: locationData.latitude,
        longitude: locationData.longitude,
      });
    });

    it('gets village location summary', async () => {
      const res = await request(app).get(
        `/api/v1/villages/${villageId}/location/summary`
      );

      expect(res.status).toBe(200);
      expect(res.body.data.locationSummary).toBe(
        locationData.locationSummary
      );
    });

    it('gets village terrain', async () => {
      const res = await request(app).get(
        `/api/v1/villages/${villageId}/location/terrain`
      );

      expect(res.status).toBe(200);
      expect(res.body.data.terrain).toBe(locationData.terrain);
    });

    it('gets village access description', async () => {
      const res = await request(app).get(
        `/api/v1/villages/${villageId}/location/access`
      );

      expect(res.status).toBe(200);
      expect(res.body.data.accessDescription).toBe(
        locationData.accessDescription
      );
    });

    it('gets village measurements', async () => {
      const res = await request(app).get(
        `/api/v1/villages/${villageId}/location/measurements`
      );

      expect(res.status).toBe(200);
      expect(res.body.data.elevationMeters).toBe(550);
      expect(res.body.data.landAreaDunums).toBe(1200);
    });

    it('returns 404 when location does not exist', async () => {
      const res = await request(app).get(
        `/api/v1/villages/${secondVillageId}/location`
      );

      expect(res.status).toBe(404);
      expect(res.body.code).toBe('VILLAGE_LOCATION_NOT_FOUND');
    });

    it('rejects an invalid village ID', async () => {
      const res = await request(app).get(
        '/api/v1/villages/abc/location'
      );

      expect(res.status).toBe(400);
    });
  });

  describe('Update Location', () => {
    it('updates an existing location', async () => {
      const res = await request(app)
        .put(`/api/v1/villages/${villageId}/location`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          terrain: 'Hilly',
          elevationMeters: 600,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.terrain).toBe('Hilly');
      expect(res.body.data.elevationMeters).toBe(600);
    });

    it('rejects an empty update body', async () => {
      const res = await request(app)
        .put(`/api/v1/villages/${villageId}/location`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_FAILED');
    });

    it('returns 404 when updating a nonexistent location', async () => {
      const res = await request(app)
        .put(`/api/v1/villages/${secondVillageId}/location`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ terrain: 'Hilly' });

      expect(res.status).toBe(404);
      expect(res.body.code).toBe('VILLAGE_LOCATION_NOT_FOUND');
    });
  });

  describe('Delete Location', () => {
    it('deletes an existing location', async () => {
      const res = await request(app)
        .delete(`/api/v1/villages/${villageId}/location`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeNull();
    });

    it('returns 404 when deleting an already deleted location', async () => {
      const res = await request(app)
        .delete(`/api/v1/villages/${villageId}/location`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(404);
      expect(res.body.code).toBe('VILLAGE_LOCATION_NOT_FOUND');
    });
  });
});

describe('Geography: Neighboring Locations', () => {
  describe('Permissions', () => {
    it('rejects creating a neighboring location without authentication', async () => {
      const res = await request(app)
        .post(`/api/v1/villages/${villageId}/neighboring-locations`)
        .send(neighboringLocationData);

      expect(res.status).toBe(401);
    });

    it('rejects creating a neighboring location by a normal user', async () => {
      const res = await request(app)
        .post(`/api/v1/villages/${villageId}/neighboring-locations`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(neighboringLocationData);

      expect(res.status).toBe(403);
    });
  });

  describe('Create Neighboring Location', () => {
    it('creates a neighboring location successfully', async () => {
      const res = await request(app)
        .post(`/api/v1/villages/${villageId}/neighboring-locations`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(neighboringLocationData);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.villageId).toBe(villageId);
      expect(res.body.data.neighborName).toBe(
        neighboringLocationData.neighborName
      );

      neighboringLocationId = res.body.data.id;
    });

    it('rejects an invalid direction', async () => {
      const res = await request(app)
        .post(`/api/v1/villages/${villageId}/neighboring-locations`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...neighboringLocationData,
          direction: 'northwest',
        });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_FAILED');
    });

    it('rejects a non-positive distance', async () => {
      const res = await request(app)
        .post(`/api/v1/villages/${villageId}/neighboring-locations`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...neighboringLocationData,
          distanceKm: -5,
        });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_FAILED');
    });

    it('rejects a missing neighbor name', async () => {
      const res = await request(app)
        .post(`/api/v1/villages/${villageId}/neighboring-locations`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          direction: 'east',
        });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_FAILED');
    });

    it('rejects creating a neighbor for a nonexistent village', async () => {
      const res = await request(app)
        .post('/api/v1/villages/99999/neighboring-locations')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(neighboringLocationData);

      expect(res.status).toBe(404);
      expect(res.body.code).toBe('VILLAGE_NOT_FOUND');
    });
  });

  describe('Get Neighboring Locations', () => {
    it('gets all neighboring locations for a village', async () => {
      const res = await request(app).get(
        `/api/v1/villages/${villageId}/neighboring-locations`
      );

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].neighborName).toBe('Beit Furik');
    });

    it('gets a neighboring location by ID', async () => {
      const res = await request(app).get(
        `/api/v1/villages/${villageId}/neighboring-locations/${neighboringLocationId}`
      );

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(neighboringLocationId);
    });

    it('returns 404 for a nonexistent neighboring location', async () => {
      const res = await request(app).get(
        `/api/v1/villages/${villageId}/neighboring-locations/99999`
      );

      expect(res.status).toBe(404);
      expect(res.body.code).toBe('NEIGHBORING_LOCATION_NOT_FOUND');
    });

    it('does not expose a neighbor belonging to another village', async () => {
      const res = await request(app).get(
        `/api/v1/villages/${secondVillageId}/neighboring-locations/${neighboringLocationId}`
      );

      expect(res.status).toBe(404);
      expect(res.body.code).toBe('NEIGHBORING_LOCATION_NOT_FOUND');
    });
  });

  describe('Update Neighboring Location', () => {
    it('updates an existing neighboring location', async () => {
      const res = await request(app)
        .put(
          `/api/v1/villages/${villageId}/neighboring-locations/${neighboringLocationId}`
        )
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          distanceKm: 7,
          direction: 'north-east',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.distanceKm).toBe(7);
      expect(res.body.data.direction).toBe('north-east');
    });

    it('rejects an empty update body', async () => {
      const res = await request(app)
        .put(
          `/api/v1/villages/${villageId}/neighboring-locations/${neighboringLocationId}`
        )
        .set('Authorization', `Bearer ${adminToken}`)
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_FAILED');
    });

    it('rejects updating a neighbor through another village ID', async () => {
      const res = await request(app)
        .put(
          `/api/v1/villages/${secondVillageId}/neighboring-locations/${neighboringLocationId}`
        )
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ distanceKm: 9 });

      expect(res.status).toBe(404);
      expect(res.body.code).toBe('NEIGHBORING_LOCATION_NOT_FOUND');
    });
  });

  describe('Delete Neighboring Location', () => {
    it('deletes an existing neighboring location', async () => {
      const res = await request(app)
        .delete(
          `/api/v1/villages/${villageId}/neighboring-locations/${neighboringLocationId}`
        )
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeNull();
    });

    it('returns 404 when deleting an already deleted neighbor', async () => {
      const res = await request(app)
        .delete(
          `/api/v1/villages/${villageId}/neighboring-locations/${neighboringLocationId}`
        )
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(404);
      expect(res.body.code).toBe('NEIGHBORING_LOCATION_NOT_FOUND');
    });
  });
});

describe('Geography: Nearby Villages Search', () => {
  beforeAll(async () => {
    // Create a location for the second village
    const res = await request(app)
      .post(`/api/v1/villages/${secondVillageId}/location`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...locationData,
        latitude: 32.225,
        longitude: 35.258,
      });

    expect(res.status).toBe(201);
  });

  it('rejects invalid nearby search query parameters', async () => {
    const res = await request(app).get(
      '/api/v1/villages/location/nearby?lat=abc&lng=35.25'
    );

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
  });

  it('returns nearby villages with distance and pagination', async () => {
    const res = await request(app).get(
      '/api/v1/villages/location/nearby?lat=32.2211&lng=35.2544&radiusKm=10&limit=20&offset=0'
    );

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);

    const nearbyVillage = res.body.data.find(
      (item) => item.villageId === secondVillageId
    );

    expect(nearbyVillage).toBeDefined();
    expect(typeof nearbyVillage.distanceKm).toBe('number');
    expect(nearbyVillage.distanceKm).toBeGreaterThan(0);

    expect(res.body.pagination).toEqual({
      limit: 20,
      offset: 0,
      count: res.body.data.length,
    });
  });

  it('returns an empty list when no villages are within the radius', async () => {
    const res = await request(app).get(
      '/api/v1/villages/location/nearby?lat=0&lng=0&radiusKm=1'
    );

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.pagination.count).toBe(0);
  });
});
