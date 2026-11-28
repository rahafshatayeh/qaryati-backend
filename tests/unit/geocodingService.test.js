
const {
  createGeocodingService,
} = require('../../services/geocoding/geocodingService');

const GeocodingError = require('../../services/geocoding/geocodingError');

describe('Geocoding Service', () => {
  let provider;
  let service;

  const location = {
    latitude: 32.2211,
    longitude: 35.2544,
    displayName: 'Nablus, Palestine',
    provider: 'nominatim',
  };

  beforeEach(() => {
    jest.useRealTimers();

    provider = {
      geocode: jest.fn().mockResolvedValue(location),
    };

    service = createGeocodingService({
      provider,
      timeoutMs: 100,
      maxRetries: 2,
      backoffMs: 0,
      minIntervalMs: 0,
      maxQueueWaitMs: 100,
      cacheTtlMs: 1000,
      cacheMaxSize: 10,
    });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe('Initialization', () => {
    it('requires a valid provider', () => {
      expect(() => createGeocodingService()).toThrow(
        'A geocoding provider with a geocode() method is required'
      );

      expect(() =>
        createGeocodingService({ provider: {} })
      ).toThrow(
        'A geocoding provider with a geocode() method is required'
      );
    });
  });

  describe('Geocoding', () => {
    it('returns coordinates successfully', async () => {
      const result = await service.geocode('Nablus');

      expect(result).toEqual({
        ...location,
        cached: false,
      });

      expect(provider.geocode).toHaveBeenCalledTimes(1);
      expect(provider.geocode).toHaveBeenCalledWith(
        'Nablus',
        expect.objectContaining({
          signal: expect.any(AbortSignal),
        })
      );
    });

    it('normalizes whitespace in the query', async () => {
      await service.geocode('  Nablus   Palestine  ');

      expect(provider.geocode).toHaveBeenCalledWith(
        'Nablus Palestine',
        expect.any(Object)
      );
    });

    it('rejects an empty query', async () => {
      await expect(service.geocode('   ')).rejects.toMatchObject({
        code: 'GEOCODING_QUERY_INVALID',
        statusCode: 400,
      });

      expect(provider.geocode).not.toHaveBeenCalled();
    });

    it('rejects a missing query', async () => {
      await expect(service.geocode(undefined)).rejects.toMatchObject({
        code: 'GEOCODING_QUERY_INVALID',
        statusCode: 400,
      });

      expect(provider.geocode).not.toHaveBeenCalled();
    });

    it('rejects a query longer than 200 characters', async () => {
      await expect(
        service.geocode('a'.repeat(201))
      ).rejects.toMatchObject({
        code: 'GEOCODING_QUERY_INVALID',
        statusCode: 400,
      });

      expect(provider.geocode).not.toHaveBeenCalled();
    });

    it('accepts a query with exactly 200 characters', async () => {
      await service.geocode('a'.repeat(200));

      expect(provider.geocode).toHaveBeenCalledTimes(1);
    });

    it('returns null when provider finds no location', async () => {
      provider.geocode.mockResolvedValue(null);

      const result = await service.geocode('Unknown Place');

      expect(result).toBeNull();
    });
  });

  describe('Caching', () => {
    it('returns cached results without calling provider again', async () => {
      const first = await service.geocode('Nablus');
      const second = await service.geocode('Nablus');

      expect(first.cached).toBe(false);
      expect(second.cached).toBe(true);
      expect(provider.geocode).toHaveBeenCalledTimes(1);
    });

    it('uses the same cache key regardless of letter case', async () => {
      await service.geocode('Nablus');

      const result = await service.geocode('NABLUS');

      expect(result.cached).toBe(true);
      expect(provider.geocode).toHaveBeenCalledTimes(1);
    });

    it('uses the same cache key after whitespace normalization', async () => {
      await service.geocode('Nablus Palestine');

      const result = await service.geocode('  Nablus   Palestine ');

      expect(result.cached).toBe(true);
      expect(provider.geocode).toHaveBeenCalledTimes(1);
    });

    it('expires cached results after the TTL', async () => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2026-01-01T00:00:00Z'));

      await service.geocode('Nablus');

      jest.advanceTimersByTime(1001);

      await service.geocode('Nablus');

      expect(provider.geocode).toHaveBeenCalledTimes(2);
    });

    it('clears the cache using clearCache', async () => {
      await service.geocode('Nablus');

      service.clearCache();

      await service.geocode('Nablus');

      expect(provider.geocode).toHaveBeenCalledTimes(2);
    });

    it('does not cache a failed request', async () => {
      provider.geocode
        .mockRejectedValueOnce(
          new GeocodingError('Temporary failure', {
            retryable: false,
          })
        )
        .mockResolvedValueOnce(location);

      await expect(service.geocode('Nablus')).rejects.toThrow(
        'Temporary failure'
      );

      const result = await service.geocode('Nablus');

      expect(result.cached).toBe(false);
      expect(provider.geocode).toHaveBeenCalledTimes(2);
    });
  });

  describe('Retry', () => {
    it('retries when provider returns a retryable error', async () => {
      provider.geocode
        .mockRejectedValueOnce(
          new GeocodingError('Temporary failure', {
            retryable: true,
          })
        )
        .mockResolvedValueOnce(location);

      const result = await service.geocode('Nablus');

      expect(result.latitude).toBe(32.2211);
      expect(provider.geocode).toHaveBeenCalledTimes(2);
    });

    it('stops retrying after maxRetries', async () => {
      provider.geocode.mockRejectedValue(
        new GeocodingError('Temporary failure', {
          retryable: true,
        })
      );

      await expect(service.geocode('Nablus')).rejects.toMatchObject({
        code: 'GEOCODING_UNAVAILABLE',
      });

      expect(provider.geocode).toHaveBeenCalledTimes(3);
    });

    it('does not retry a non-retryable error', async () => {
      provider.geocode.mockRejectedValue(
        new GeocodingError('Invalid response', {
          code: 'GEOCODING_BAD_RESPONSE',
          retryable: false,
          statusCode: 502,
        })
      );

      await expect(service.geocode('Nablus')).rejects.toMatchObject({
        code: 'GEOCODING_BAD_RESPONSE',
      });

      expect(provider.geocode).toHaveBeenCalledTimes(1);
    });

    it('returns the last retryable GeocodingError', async () => {
      const error = new GeocodingError('Service timed out', {
        code: 'GEOCODING_TIMEOUT',
        statusCode: 504,
        retryable: true,
      });

      provider.geocode.mockRejectedValue(error);

      await expect(service.geocode('Nablus')).rejects.toBe(error);

      expect(provider.geocode).toHaveBeenCalledTimes(3);
    });
  });

  describe('Timeout', () => {
    it('passes an AbortSignal to the provider', async () => {
      await service.geocode('Nablus');

      const options = provider.geocode.mock.calls[0][1];

      expect(options.signal).toBeInstanceOf(AbortSignal);
    });

    it('clears the timeout after a successful provider response', async () => {
      const clearTimeoutSpy = jest.spyOn(global, 'clearTimeout');

      await service.geocode('Nablus');

      expect(clearTimeoutSpy).toHaveBeenCalled();
    });
  });

  describe('Concurrent Requests', () => {
    it('shares one provider request for identical pending queries', async () => {
      let resolveProvider;

      provider.geocode.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveProvider = resolve;
          })
      );

      const first = service.geocode('Nablus');
      const second = service.geocode('Nablus');

      await Promise.resolve();
      await Promise.resolve();

      expect(provider.geocode).toHaveBeenCalledTimes(1);

      resolveProvider(location);

      const [firstResult, secondResult] = await Promise.all([
        first,
        second,
      ]);

      expect(firstResult).toEqual(secondResult);
    });
  });

  describe('Rate Limiting Queue', () => {
    it('rejects a request when its queue wait exceeds the maximum', async () => {
      const queuedService = createGeocodingService({
        provider,
        minIntervalMs: 1000,
        maxQueueWaitMs: 0,
        maxRetries: 0,
      });

      const first = queuedService.geocode('Nablus');

      await first;

      await expect(
        queuedService.geocode('Ramallah')
      ).rejects.toMatchObject({
        code: 'GEOCODING_BUSY',
      });

      expect(provider.geocode).toHaveBeenCalledTimes(1);
    });
  });
});
