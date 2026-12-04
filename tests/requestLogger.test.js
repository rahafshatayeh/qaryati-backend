const request = require('supertest');
const express = require('express');
const app = require('../app');
const logger = require('../utils/logger');
const requestLogger = require('../middlewares/requestLogger');
const { errorHandler } = require('../middlewares/errorHandler');

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

describe('Request Logging and Request ID', () => {
  let testApp;
  let infoSpy;
  let warnSpy;
  let errorSpy;

  beforeEach(() => {
    infoSpy = jest.spyOn(logger, 'info').mockImplementation(() => {});
    warnSpy = jest.spyOn(logger, 'warn').mockImplementation(() => {});
    errorSpy = jest.spyOn(logger, 'error').mockImplementation(() => {});

    testApp = express();

    testApp.use(requestLogger);
    testApp.use(express.json());

    testApp.get('/success', (req, res) => {
      res.status(200).json({ success: true });
    });

    testApp.get('/bad-request', (req, res) => {
      res.status(400).json({ success: false });
    });

    testApp.get('/server-error', (req, res, next) => {
      next(new Error('Simulated server error'));
    });

    testApp.post('/sensitive', (req, res) => {
      res.status(200).json({ success: true });
    });

    testApp.get('/sensitive-error', (req, res, next) => {
      const error = new Error(
        'Database password: private-error-password'
      );

      error.stack = 'Sensitive stack: private-stack-token';

      next(error);
    });

    testApp.use(errorHandler);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('generates a UUID when no request ID is provided', async () => {
    const res = await request(testApp).get('/success');

    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toMatch(UUID_PATTERN);
  });

  it('preserves a valid incoming request ID', async () => {
    const res = await request(testApp)
      .get('/success')
      .set('X-Request-ID', 'client-request-123');

    expect(res.headers['x-request-id']).toBe('client-request-123');
  });

  it('replaces an invalid incoming request ID', async () => {
    const res = await request(testApp)
      .get('/success')
      .set('X-Request-ID', 'invalid request id!');

    expect(res.headers['x-request-id']).toMatch(UUID_PATTERN);
  });

  it('replaces a request ID longer than 100 characters', async () => {
    const res = await request(testApp)
      .get('/success')
      .set('X-Request-ID', 'a'.repeat(101));

    expect(res.headers['x-request-id']).toMatch(UUID_PATTERN);
  });

  it('returns the same request ID in the error body and header', async () => {
    const res = await request(app)
      .get('/api/v1/nonexistent-logging-test-route')
      .set('X-Request-ID', 'error-request-123');

    expect(res.status).toBe(404);
    expect(res.headers['x-request-id']).toBe('error-request-123');
    expect(res.body.requestId).toBe(res.headers['x-request-id']);
  });

  it('logs successful requests at INFO level', async () => {
    const res = await request(testApp).get('/success');

    expect(infoSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'HTTP request completed',
        requestId: res.headers['x-request-id'],
        method: 'GET',
        path: '/success',
        statusCode: 200,
        durationMs: expect.any(Number),
      })
    );

    expect(warnSpy).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('logs client errors at WARN level', async () => {
    const res = await request(testApp).get('/bad-request');

    expect(res.status).toBe(400);

    expect(warnSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        requestId: res.headers['x-request-id'],
        method: 'GET',
        path: '/bad-request',
        statusCode: 400,
      })
    );

    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('logs server errors at ERROR level with the same request ID', async () => {
    const res = await request(testApp).get('/server-error');

    expect(res.status).toBe(500);
    expect(res.body.message).toBe('Unexpected error');
    expect(res.body.requestId).toBe(res.headers['x-request-id']);

    expect(errorSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Request failed with server error',
        requestId: res.headers['x-request-id'],
        statusCode: 500,
        error: {
          code: 'INTERNAL_ERROR',
        },
      })
    );
  });

  it('does not log authorization tokens, request bodies or query values', async () => {
    const res = await request(testApp)
      .post('/sensitive?secret=private-query-value')
      .set('Authorization', 'Bearer private-test-token')
      .send({
        password: 'private-test-password',
      });

    expect(res.status).toBe(200);
    expect(infoSpy).toHaveBeenCalled();

    const logs = JSON.stringify([
      ...infoSpy.mock.calls,
      ...warnSpy.mock.calls,
      ...errorSpy.mock.calls,
    ]);

    expect(logs).not.toContain('private-test-token');
    expect(logs).not.toContain('private-test-password');
    expect(logs).not.toContain('private-query-value');
  });

  it('does not expose sensitive error messages or stack traces in logs', async () => {
    const res = await request(testApp).get('/sensitive-error');

    expect(res.status).toBe(500);
    expect(res.body.message).toBe('Unexpected error');

    expect(errorSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        requestId: res.headers['x-request-id'],
        statusCode: 500,
        error: {
          code: 'INTERNAL_ERROR',
        },
      })
    );

    const logs = JSON.stringify([
      ...infoSpy.mock.calls,
      ...warnSpy.mock.calls,
      ...errorSpy.mock.calls,
    ]);

    expect(logs).not.toContain('private-error-password');
    expect(logs).not.toContain('private-stack-token');

    const responseBody = JSON.stringify(res.body);

    expect(responseBody).not.toContain('private-error-password');
    expect(responseBody).not.toContain('private-stack-token');
  });
});