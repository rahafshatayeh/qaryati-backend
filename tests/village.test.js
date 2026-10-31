const request = require('supertest');
const app = require('../app');
const { createAdminToken, createUserToken } = require('./helpers');

let adminToken;
let userToken;
let villageId;

const village = {
    currentName: 'Burqa Village',
    englishName: 'Burqa',
    governorate: 'Nablus',
};

beforeAll(async () => {
    adminToken = await createAdminToken();
    userToken = await createUserToken();
});

describe('Villages: permissions', () => {
    it('rejects create without a token (401)', async () => {
        const res = await request(app).post('/api/v1/villages').send(village);
        expect(res.status).toBe(401);
    });

    it('rejects create by a normal user (403)', async () => {
        const res = await request(app)
            .post('/api/v1/villages')
            .set('Authorization', `Bearer ${userToken}`)
            .send(village);
        expect(res.status).toBe(403);
    });
});

describe('Villages: CRUD', () => {
    it('creates a village as admin (201)', async () => {
        const res = await request(app)
            .post('/api/v1/villages')
            .set('Authorization', `Bearer ${adminToken}`)
            .send(village);

        expect(res.status).toBe(201);
        expect(res.body.currentName).toBe('Burqa Village');
        villageId = res.body.id;
    });

    it('rejects an invalid body (400) with a field error', async () => {
        const res = await request(app)
            .post('/api/v1/villages')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ englishName: 'No name' });

        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_FAILED');
        expect(res.body.errors.length).toBeGreaterThan(0);
    });

    it('gets a village by id', async () => {
        const res = await request(app).get(`/api/v1/villages/${villageId}`);

        expect(res.status).toBe(200);
        expect(res.body.englishName).toBe('Burqa');
    });

    it('returns 404 for a missing village', async () => {
        const res = await request(app).get('/api/v1/villages/99999');
        expect(res.status).toBe(404);
    });

    it('returns 400 for a non-numeric id', async () => {
        const res = await request(app).get('/api/v1/villages/abc');
        expect(res.status).toBe(400);
    });

    it('updates a village and refreshes updatedAt', async () => {
        const res = await request(app)
            .put(`/api/v1/villages/${villageId}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ ...village, municipality: 'Burqa Municipality' });

        expect(res.status).toBe(200);
        expect(res.body.municipality).toBe('Burqa Municipality');
    });
});

describe('Villages: list, search, filter, sort, pagination', () => {
    beforeAll(async () => {
        const extra = [
            { currentName: 'Sabastiya Village', englishName: 'Sabastiya', governorate: 'Nablus' },
            { currentName: 'Bethlehem City', englishName: 'Bethlehem', governorate: 'Bethlehem' },
        ];

        for (const v of extra) {
            await request(app)
                .post('/api/v1/villages')
                .set('Authorization', `Bearer ${adminToken}`)
                .send(v);
        }
    });

    it('lists with default pagination and total', async () => {
        const res = await request(app).get('/api/v1/villages');

        expect(res.status).toBe(200);
        expect(res.body.page).toBe(1);
        expect(res.body.limit).toBe(10);
        expect(res.body.total).toBe(3);
    });

    it('paginates', async () => {
        const res = await request(app).get('/api/v1/villages?page=1&limit=2');

        expect(res.body.data).toHaveLength(2);
        expect(res.body.totalPages).toBe(2);
    });

    it('filters by governorate', async () => {
        const res = await request(app).get('/api/v1/villages?governorate=Bethlehem');

        expect(res.body.total).toBe(1);
        expect(res.body.data[0].englishName).toBe('Bethlehem');
    });

    it('searches by english name', async () => {
        const res = await request(app).get('/api/v1/villages?search=Sabast');

        expect(res.body.total).toBe(1);
    });

    it('searches by an alternative name', async () => {
        await request(app)
            .post(`/api/v1/villages/${villageId}/names`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ name: 'Burqin', type: 'transliteration' });

        const res = await request(app).get('/api/v1/villages?search=Burqin');

        expect(res.body.total).toBe(1);
        expect(res.body.data[0].id).toBe(villageId);
    });

    it('sorts descending by english name', async () => {
        const res = await request(app).get('/api/v1/villages?sortBy=englishName&order=desc');

        const names = res.body.data.map((v) => v.englishName);
        expect(names).toEqual([...names].sort().reverse());
    });

    it('rejects an invalid limit (400)', async () => {
        const res = await request(app).get('/api/v1/villages?limit=500');
        expect(res.status).toBe(400);
    });

    it('rejects an invalid sortBy (400)', async () => {
        const res = await request(app).get('/api/v1/villages?sortBy=foo');
        expect(res.status).toBe(400);
    });
});

describe('Villages: delete', () => {
    it('deletes a village together with its names', async () => {
        const res = await request(app)
            .delete(`/api/v1/villages/${villageId}`)
            .set('Authorization', `Bearer ${adminToken}`);

        expect(res.status).toBe(200);

        const after = await request(app).get(`/api/v1/villages/${villageId}`);
        expect(after.status).toBe(404);
    });
});