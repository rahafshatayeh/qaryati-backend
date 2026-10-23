const request = require('supertest');
const app = require('../app');
const { db } = require('../db');
const { villageNameRequestHistory } = require('../db/schema');
const { createAdminToken, createUserToken } = require('./helpers');

let adminToken;
let userToken;
let villageId;
let nameId;

beforeAll(async () => {
    adminToken = await createAdminToken();
    userToken = await createUserToken();

    const res = await request(app)
        .post('/api/v1/villages')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ currentName: 'Burqa Village', englishName: 'Burqa', governorate: 'Nablus' });

    villageId = res.body.id;
});

describe('Village names: permissions', () => {
    it('rejects create without a token (401)', async () => {
        const res = await request(app)
            .post(`/api/v1/villages/${villageId}/names`)
            .send({ name: 'Burqin', type: 'transliteration' });

        expect(res.status).toBe(401);
    });

    it('rejects create by a normal user (403)', async () => {
        const res = await request(app)
            .post(`/api/v1/villages/${villageId}/names`)
            .set('Authorization', `Bearer ${userToken}`)
            .send({ name: 'Burqin', type: 'transliteration' });

        expect(res.status).toBe(403);
    });
});

describe('Village names: CRUD', () => {
    it('creates a name as admin (201)', async () => {
        const res = await request(app)
            .post(`/api/v1/villages/${villageId}/names`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ name: 'Burqin', type: 'transliteration', source: 'test source' });

        expect(res.status).toBe(201);
        expect(res.body.data.name).toBe('Burqin');
        nameId = res.body.data.id;
    });

    it('rejects an invalid type (400)', async () => {
        const res = await request(app)
            .post(`/api/v1/villages/${villageId}/names`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ name: 'x', type: 'former' });

        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_FAILED');
    });

    it('rejects a missing name (400)', async () => {
        const res = await request(app)
            .post(`/api/v1/villages/${villageId}/names`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ type: 'alternative' });

        expect(res.status).toBe(400);
    });

    it('returns 404 when adding a name to a missing village', async () => {
        const res = await request(app)
            .post('/api/v1/villages/99999/names')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ name: 'x', type: 'alternative' });

        expect(res.status).toBe(404);
    });

    it('lists the names of a village', async () => {
        const res = await request(app).get(`/api/v1/villages/${villageId}/names`);

        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(1);
        expect(res.body.data[0].name).toBe('Burqin');
    });

    it('updates a name', async () => {
        const res = await request(app)
            .put(`/api/v1/villages/${villageId}/names/${nameId}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ name: 'Burqin Edited', type: 'alternative' });

        expect(res.status).toBe(200);
        expect(res.body.data.name).toBe('Burqin Edited');
    });

    it('returns 404 when updating a missing name', async () => {
        const res = await request(app)
            .put(`/api/v1/villages/${villageId}/names/99999`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ name: 'x', type: 'alternative' });

        expect(res.status).toBe(404);
    });
});

describe('Village names: audit history', () => {
    it('logged create and update with previous data', () => {
        const rows = db.select().from(villageNameRequestHistory).all();

        expect(rows).toHaveLength(2);
        expect(rows[0].action).toBe('create');
        expect(rows[1].action).toBe('update');
        expect(rows[1].previousData.name).toBe('Burqin');
        expect(rows[1].reviewNote).toBe('Direct admin change');
        expect(rows[1].requestedBy).toBe(rows[1].reviewedBy);
    });
});

describe('Village names: delete', () => {
    it('deletes a name and logs it', async () => {
        const res = await request(app)
            .delete(`/api/v1/villages/${villageId}/names/${nameId}`)
            .set('Authorization', `Bearer ${adminToken}`);

        expect(res.status).toBe(200);

        const list = await request(app).get(`/api/v1/villages/${villageId}/names`);
        expect(list.body.data).toHaveLength(0);

        const rows = db.select().from(villageNameRequestHistory).all();
        expect(rows[rows.length - 1].action).toBe('delete');
        expect(rows[rows.length - 1].previousData.name).toBe('Burqin Edited');
    });

    it('deletes names together with their village (cascade)', async () => {
        await request(app)
            .post(`/api/v1/villages/${villageId}/names`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ name: 'Temp', type: 'alternative' });

        await request(app)
            .delete(`/api/v1/villages/${villageId}`)
            .set('Authorization', `Bearer ${adminToken}`);

        const res = await request(app).get(`/api/v1/villages/${villageId}/names`);
        expect(res.status).toBe(404);
    });
});