
const request = require('supertest');
const app = require('../app');
const { geocodingService } = require('../services/geocoding');
const { createUserToken } = require('./helpers');

jest.mock('../services/geocoding', () => ({
  geocodingService: {
    geocode: jest.fn(),
  },
}));

describe('GET /api/v1/geocode rate limiting', () => {
  it('requires authentication, serves 10 requests, and rejects the 11th', async () => {
    const token = await createUserToken();

    geocodingService.geocode.mockResolvedValue({
      latitude: 32.2211,
      longitude: 35.2544,
      displayName: 'Nablus, Palestine',
      provider: 'nominatim',
      cached: false,
    });

    const unauthenticated = await request(app).get(
      '/api/v1/geocode?query=Nablus'
    );

    expect(unauthenticated.status).toBe(401);
    expect(geocodingService.geocode).not.toHaveBeenCalled();

    const sendRequest = () =>
      request(app)
        .get('/api/v1/geocode')
        .query({ query: 'Nablus' })
        .set('Authorization', `Bearer ${token}`);

    for (let i = 0; i < 10; i += 1) {
      const response = await sendRequest();

      expect(response.status).toBe(200);

      expect(response.body).toMatchObject({
        success: true,
        message: 'Location found',
        data: {
          latitude: 32.2211,
          longitude: 35.2544,
          provider: 'nominatim',
        },
      });
    }

    const limitedResponse = await sendRequest();

    expect(limitedResponse.status).toBe(429);

    expect(limitedResponse.body).toMatchObject({
      success: false,
      status: 429,
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many geocoding requests, please try again later',
    });

    expect(geocodingService.geocode).toHaveBeenCalledTimes(10);
  });
});
