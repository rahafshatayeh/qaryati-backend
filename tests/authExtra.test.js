const request = require('supertest');
const app = require('../app');
const { createAdminToken, createUserToken } = require('./helpers');

let adminToken;
let userToken;

beforeAll(async () => {
    adminToken = await createAdminToken();
    userToken = await createUserToken();
});

describe('Auth: validation', () => {
    it('rejects a short password on register (400)', async () => {
        const res = await request(app)
            .post('/api/v1/auth/register')
            .send({ username: 'shorty', email: 'shorty@test.com', password: '123' });

        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_FAILED');
    });

    it('rejects an invalid email on register (400)', async () => {
        const res = await request(app)
            .post('/api/v1/auth/register')
            .send({ username: 'bademail', email: 'not-an-email', password: '12345678' });

        expect(res.status).toBe(400);
    });

    it('rejects login for an unknown user (401)', async () => {
        const res = await request(app)
            .post('/api/v1/auth/login')
            .send({ emailOrUsername: 'nobody', password: '12345678' });

        expect(res.status).toBe(401);
    });
});

describe('Auth: tokens', () => {
    it('rejects a malformed token (401)', async () => {
        const res = await request(app)
            .get('/api/v1/village-requests/mine')
            .set('Authorization', 'Bearer not-a-real-token');

        expect(res.status).toBe(401);
        expect(res.body.code).toBe('INVALID_TOKEN');
    });

    it('rejects a request without a token (401)', async () => {
        const res = await request(app).get('/api/v1/village-requests/mine');
        expect(res.status).toBe(401);
    });
});

describe('Auth: change password', () => {
    it('rejects a wrong current password (400)', async () => {
        const res = await request(app)
            .patch('/api/v1/auth/change-password')
            .set('Authorization', `Bearer ${userToken}`)
            .send({ currentPassword: 'wrong-password', newPassword: 'newpass123' });

        expect(res.status).toBe(400);
    });

    it('rejects the same password as the new one (400)', async () => {
        const res = await request(app)
            .patch('/api/v1/auth/change-password')
            .set('Authorization', `Bearer ${userToken}`)
            .send({ currentPassword: '12345678', newPassword: '12345678' });

        expect(res.status).toBeGreaterThanOrEqual(400);
    });

    it('changes the password, then login works only with the new one', async () => {
        const change = await request(app)
            .patch('/api/v1/auth/change-password')
            .set('Authorization', `Bearer ${userToken}`)
            .send({ currentPassword: '12345678', newPassword: 'newpass123' });

        expect(change.status).toBe(200);

        const oldLogin = await request(app)
            .post('/api/v1/auth/login')
            .send({ emailOrUsername: 'normal', password: '12345678' });
        expect(oldLogin.status).toBe(401);

        const newLogin = await request(app)
            .post('/api/v1/auth/login')
            .send({ emailOrUsername: 'normal', password: 'newpass123' });
        expect(newLogin.status).toBe(200);
    });
});

describe('Admin: roles', () => {
    let targetId;

    beforeAll(async () => {
        const res = await request(app)
            .post('/api/v1/auth/register')
            .send({ username: 'target', email: 'target@test.com', password: '12345678' });
        targetId = res.body.user.id;
    });

    it('forbids a normal user from promoting (403)', async () => {
        const res = await request(app)
            .patch(`/api/v1/admin/users/${targetId}/promote`)
            .set('Authorization', `Bearer ${userToken}`);

        expect(res.status).toBe(403);
    });

    it('lets an admin promote a user to Admin', async () => {
        const res = await request(app)
            .patch(`/api/v1/admin/users/${targetId}/promote`)
            .set('Authorization', `Bearer ${adminToken}`);

        expect(res.status).toBe(200);
        expect(res.body.user.role).toBe('Admin');
    });

    it('rejects promoting someone who is already Admin', async () => {
        const res = await request(app)
            .patch(`/api/v1/admin/users/${targetId}/promote`)
            .set('Authorization', `Bearer ${adminToken}`);

        expect(res.status).toBeGreaterThanOrEqual(400);
    });

    it('returns 404 for a missing user', async () => {
        const res = await request(app)
            .patch('/api/v1/admin/users/99999/promote')
            .set('Authorization', `Bearer ${adminToken}`);

        expect(res.status).toBe(404);
    });

    it('lets an admin create another admin (201)', async () => {
        const res = await request(app)
            .post('/api/v1/admin/admins')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ username: 'admin2', email: 'admin2@test.com', password: '12345678' });

        expect(res.status).toBe(201);
        expect(res.body.user.role).toBe('Admin');
    });
});