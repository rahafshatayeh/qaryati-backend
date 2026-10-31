const request = require('supertest');
const app = require('../app');

const user = { username: 'tester', email: 'tester@test.com', password: '12345678' };

describe('Auth', () => {
    it('registers a new user with role User', async () => {
        const res = await request(app).post('/api/v1/auth/register').send(user);

        expect(res.status).toBe(201);
        expect(res.body.user.role).toBe('User');
        expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('rejects a duplicate email', async () => {
        const res = await request(app).post('/api/v1/auth/register').send(user);

        expect(res.status).toBeGreaterThanOrEqual(400);
    });

    it('logs in and returns a token', async () => {
        const res = await request(app)
            .post('/api/v1/auth/login')
            .send({ emailOrUsername: user.username, password: user.password });

        expect(res.status).toBe(200);
        expect(res.body.token).toBeDefined();
    });

    it('rejects a wrong password', async () => {
        const res = await request(app)
            .post('/api/v1/auth/login')
            .send({ emailOrUsername: user.username, password: 'wrong-password' });

        expect(res.status).toBe(401);
    });
});