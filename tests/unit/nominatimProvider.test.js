
const {
  createNominatimProvider,
} = require('../../services/geocoding/nominatimProvider');

const GeocodingError = require('../../services/geocoding/geocodingError');

describe('Nominatim Provider', () => {
  let provider;

  beforeEach(() => {
    provider = createNominatimProvider({
      userAgent: 'qaryati-test/1.0',
      countryCodes: 'ps',
    });

    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('has the correct provider name', () => {
    expect(provider.name).toBe('nominatim');
  });

  it('returns coordinates successfully', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue([
        {
          lat: '32.2211',
          lon: '35.2544',
          display_name: 'Nablus, Palestine',
        },
      ]),
    });

    const result = await provider.geocode('Nablus');

    expect(result).toEqual({
      latitude: 32.2211,
      longitude: 35.2544,
      displayName: 'Nablus, Palestine',
      provider: 'nominatim',
    });
  });

  it('sends the correct query parameters', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue([]),
    });

    await provider.geocode('Nablus');

    const [url, options] = global.fetch.mock.calls[0];
    const parsedUrl = new URL(url);

    expect(parsedUrl.searchParams.get('q')).toBe('Nablus');
    expect(parsedUrl.searchParams.get('format')).toBe('jsonv2');
    expect(parsedUrl.searchParams.get('limit')).toBe('1');
    expect(parsedUrl.searchParams.get('countrycodes')).toBe('ps');
    expect(parsedUrl.searchParams.get('accept-language')).toBe('ar');

    expect(options.headers['User-Agent']).toBe('qaryati-test/1.0');
  });

  it('passes the AbortSignal to fetch', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue([]),
    });

    const controller = new AbortController();

    await provider.geocode('Nablus', {
      signal: controller.signal,
    });

    expect(global.fetch.mock.calls[0][1].signal).toBe(
      controller.signal
    );
  });

  it('returns null when no results are found', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue([]),
    });

    const result = await provider.geocode('Unknown Place');

    expect(result).toBeNull();
  });

  it('converts latitude and longitude to numbers', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue([
        {
          lat: '31.9',
          lon: '35.2',
          display_name: 'Test Place',
        },
      ]),
    });

    const result = await provider.geocode('Test Place');

    expect(typeof result.latitude).toBe('number');
    expect(typeof result.longitude).toBe('number');
  });

  it('removes directional Unicode marks from display name', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue([
        {
          lat: '32.2',
          lon: '35.2',
          display_name: '\u200FNablus\u200E',
        },
      ]),
    });

    const result = await provider.geocode('Nablus');

    expect(result.displayName).toBe('Nablus');
  });

  it('throws timeout error when fetch is aborted', async () => {
    global.fetch.mockRejectedValue(
      Object.assign(new Error('Aborted'), {
        name: 'AbortError',
      })
    );

    await expect(provider.geocode('Nablus')).rejects.toMatchObject({
      name: 'GeocodingError',
      code: 'GEOCODING_TIMEOUT',
      statusCode: 504,
      retryable: true,
    });
  });

  it('throws retryable error when service is unreachable', async () => {
    global.fetch.mockRejectedValue(new Error('Network error'));

    await expect(provider.geocode('Nablus')).rejects.toMatchObject({
      name: 'GeocodingError',
      code: 'GEOCODING_UNAVAILABLE',
      retryable: true,
    });
  });

  it('throws a non-retryable error for HTTP 400', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 400,
    });

    await expect(provider.geocode('Nablus')).rejects.toMatchObject({
      name: 'GeocodingError',
      retryable: false,
      upstreamStatus: 400,
    });
  });

  it('throws a retryable error for HTTP 429', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 429,
    });

    await expect(provider.geocode('Nablus')).rejects.toMatchObject({
      name: 'GeocodingError',
      retryable: true,
      upstreamStatus: 429,
    });
  });

  it('throws a retryable error for HTTP 500', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 500,
    });

    await expect(provider.geocode('Nablus')).rejects.toMatchObject({
      name: 'GeocodingError',
      retryable: true,
      upstreamStatus: 500,
    });
  });

  it('throws an error when JSON response is invalid', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: jest.fn().mockRejectedValue(new Error('Invalid JSON')),
    });

    await expect(provider.geocode('Nablus')).rejects.toMatchObject({
      name: 'GeocodingError',
      code: 'GEOCODING_BAD_RESPONSE',
      statusCode: 502,
      retryable: false,
    });
  });

  it('rejects invalid coordinates', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue([
        {
          lat: 'invalid',
          lon: '35.2',
          display_name: 'Nablus',
        },
      ]),
    });

    await expect(provider.geocode('Nablus')).rejects.toMatchObject({
      name: 'GeocodingError',
      code: 'GEOCODING_BAD_RESPONSE',
      statusCode: 502,
    });
  });
});
