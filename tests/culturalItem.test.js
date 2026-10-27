const request = require('supertest');
const app = require('../app');
const { db } = require('../db');
const { culturalItems, culturalItemRequestHistory } = require('../db/HistoryAndHeritage.schema');
const { createAdminToken, createUserToken } = require('./helpers');

let adminToken;
let userToken;
let villageId;

const auth = (token) => ({ Authorization: `Bearer ${token}` });
const itemsUrl = () => `/api/v1/villages/${villageId}/cultural-items`;
const item = (overrides = {}) => ({ name: 'Maqluba', category: 'food', ...overrides });

const createItem = (body) => request(app).post(itemsUrl()).set(auth(adminToken)).send(body);
const submit = (body) =>
    request(app).post('/api/v1/cultural-item-requests').set(auth(userToken)).send(body);

beforeAll(async () => {
    adminToken = await createAdminToken();
    userToken = await createUserToken();

    const res = await request(app)
        .post('/api/v1/villages')
        .set(auth(adminToken))
        .send({ currentName: 'Cultural Village', governorate: 'Nablus' });

    villageId = res.body.id;
});

describe('Cultural items: admin create', () => {
    it('creates an item (201)', async () => {
        const res = await createItem(item({ description: 'Traditional dish', source: 'Oral history' }));

        expect(res.status).toBe(201);
        expect(res.body.data.name).toBe('Maqluba');
        expect(res.body.data.villageId).toBe(villageId);
    });

    it('rejects without a token (401)', async () => {
        const res = await request(app).post(itemsUrl()).send(item({ name: 'No Token' }));
        expect(res.status).toBe(401);
    });

    it('forbids a normal user (403)', async () => {
        const res = await request(app).post(itemsUrl()).set(auth(userToken)).send(item({ name: 'User' }));
        expect(res.status).toBe(403);
    });

    it('rejects an unknown category (400)', async () => {
        const res = await createItem(item({ name: 'Castle', category: 'music' }));
        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_FAILED');
    });

    it('rejects a missing name (400)', async () => {
        const res = await createItem({ category: 'food' });
        expect(res.status).toBe(400);
    });

    it('rejects a duplicate name in the same village, ignoring case (409)', async () => {
        const res = await createItem(item({ name: 'maqluba' }));
        expect(res.status).toBe(409);
        expect(res.body.code).toBe('CULTURAL_ITEM_ALREADY_EXISTS');
    });

    it('returns 404 for a missing village', async () => {
        const res = await request(app)
            .post('/api/v1/villages/99999/cultural-items')
            .set(auth(adminToken))
            .send(item({ name: 'Orphan' }));

        expect(res.status).toBe(404);
    });
});

describe('Cultural items: read', () => {
    beforeAll(async () => {
        await createItem({ name: 'Pottery', category: 'craft' });
        await createItem({ name: 'Olive Harvest', category: 'agricultural_practice' });
    });

    it('lists items without a token (200)', async () => {
        const res = await request(app).get(itemsUrl());

        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(3);
        expect(res.body.pagination.total).toBe(3);
    });

    it('paginates', async () => {
        const res = await request(app).get(`${itemsUrl()}?page=2&limit=2`);

        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(1);
        expect(res.body.pagination.totalPages).toBe(2);
    });

    it('filters by category', async () => {
        const res = await request(app).get(`${itemsUrl()}?category=agricultural_practice`);

        expect(res.body.data).toHaveLength(1);
        expect(res.body.data[0].name).toBe('Olive Harvest');
    });

    it('searches by name', async () => {
        const res = await request(app).get(`${itemsUrl()}?search=pottery`);

        expect(res.body.data).toHaveLength(1);
        expect(res.body.data[0].name).toBe('Pottery');
    });

    it('sorts by name descending', async () => {
        const res = await request(app).get(`${itemsUrl()}?sortBy=name&order=desc`);
        const names = res.body.data.map((s) => s.name);

        expect(names).toEqual(['Pottery', 'Olive Harvest', 'Maqluba']);
    });

    it('rejects an invalid query (400)', async () => {
        const res = await request(app).get(`${itemsUrl()}?category=music`);
        expect(res.status).toBe(400);
    });

    it('gets one item', async () => {
        const list = await request(app).get(itemsUrl());
        const res = await request(app).get(`${itemsUrl()}/${list.body.data[0].id}`);

        expect(res.status).toBe(200);
    });

    it('returns 404 for a missing item', async () => {
        const res = await request(app).get(`${itemsUrl()}/99999`);

        expect(res.status).toBe(404);
        expect(res.body.code).toBe('CULTURAL_ITEM_NOT_FOUND');
    });
});

describe('Cultural items: admin update and delete', () => {
    let itemId;

    beforeAll(async () => {
        const res = await createItem({ name: 'Temp Item', category: 'other' });
        itemId = res.body.data.id;
    });

    it('updates an item (200)', async () => {
        const res = await request(app)
            .put(`${itemsUrl()}/${itemId}`)
            .set(auth(adminToken))
            .send({ name: 'Temp Item', description: 'Now described', category: 'other' });

        expect(res.status).toBe(200);
        expect(res.body.data.description).toBe('Now described');
    });

    it('rejects renaming to an existing name and category (409)', async () => {
        const res = await request(app)
            .put(`${itemsUrl()}/${itemId}`)
            .set(auth(adminToken))
            .send({ name: 'Pottery', category: 'craft' });

        expect(res.status).toBe(409);
    });

    it('forbids a normal user from updating (403)', async () => {
        const res = await request(app)
            .put(`${itemsUrl()}/${itemId}`)
            .set(auth(userToken))
            .send({ name: 'Hacked', category: 'other' });

        expect(res.status).toBe(403);
    });

    it('returns 404 when updating a missing item', async () => {
        const res = await request(app)
            .put(`${itemsUrl()}/99999`)
            .set(auth(adminToken))
            .send({ name: 'x', category: 'other' });

        expect(res.status).toBe(404);
    });

    it('logs direct admin changes to history', () => {
        const rows = db.select().from(culturalItemRequestHistory).all();
        const direct = rows.filter((r) => r.reviewNote === 'Direct admin change');

        expect(direct.length).toBeGreaterThanOrEqual(2);
        expect(direct.some((r) => r.action === 'update' && r.previousData)).toBe(true);
    });

    it('deletes an item (200) and then it is gone (404)', async () => {
        const del = await request(app).delete(`${itemsUrl()}/${itemId}`).set(auth(adminToken));
        expect(del.status).toBe(200);

        const get = await request(app).get(`${itemsUrl()}/${itemId}`);
        expect(get.status).toBe(404);
    });
});

describe('Cultural items: change requests', () => {
    it('rejects without a token (401)', async () => {
        const res = await request(app)
            .post('/api/v1/cultural-item-requests')
            .send({ action: 'create', villageId, data: item({ name: 'x' }) });

        expect(res.status).toBe(401);
    });

    it('accepts a create request (201)', async () => {
        const res = await submit({ action: 'create', villageId, data: item({ name: 'Proposed Dish', category: 'food' }) });

        expect(res.status).toBe(201);
        expect(res.body.data.culturalItemId).toBeNull();
    });

    it('returns 400 for invalid data', async () => {
        const res = await submit({ action: 'create', villageId, data: { name: 'x', category: 'music' } });
        expect(res.status).toBe(400);
    });

    it('returns 400 when update has no culturalItemId', async () => {
        const res = await submit({ action: 'update', villageId, data: item({ name: 'x' }) });
        expect(res.status).toBe(400);
    });

    it('returns 404 for a missing target item', async () => {
        const res = await submit({ action: 'delete', villageId, culturalItemId: 99999 });
        expect(res.status).toBe(404);
    });

    it('lists only my requests', async () => {
        const res = await request(app).get('/api/v1/cultural-item-requests/mine').set(auth(userToken));

        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(1);
    });

    it('forbids a normal user from listing pending requests (403)', async () => {
        const res = await request(app).get('/api/v1/cultural-item-requests').set(auth(userToken));
        expect(res.status).toBe(403);
    });

    it('forbids a normal user from approving (403)', async () => {
        const res = await request(app)
            .patch('/api/v1/cultural-item-requests/1/approve')
            .set(auth(userToken))
            .send({});

        expect(res.status).toBe(403);
    });
});

describe('Cultural items: review', () => {
    const pending = async () => {
        const res = await request(app).get('/api/v1/cultural-item-requests').set(auth(adminToken));
        return res.body.data;
    };

    it('approves a create request: applies it, logs it, removes it from pending', async () => {
        const [req1] = await pending();

        const res = await request(app)
            .patch(`/api/v1/cultural-item-requests/${req1.id}/approve`)
            .set(auth(adminToken))
            .send({ reviewNote: 'Verified' });

        expect(res.status).toBe(200);
        expect(await pending()).toHaveLength(0);

        const list = await request(app).get(`${itemsUrl()}?search=dish`);
        expect(list.body.data).toHaveLength(1);

        const history = db.select().from(culturalItemRequestHistory).all();
        expect(history.some((h) => h.decision === 'approved' && h.reviewNote === 'Verified')).toBe(true);
    });

    it('returns 404 when reviewing the same request twice', async () => {
        const res = await request(app)
            .patch('/api/v1/cultural-item-requests/1/approve')
            .set(auth(adminToken))
            .send({});

        expect(res.status).toBe(404);
        expect(res.body.code).toBe('REQUEST_NOT_FOUND');
    });

    it('rejects a request: nothing is applied, but it is logged', async () => {
        const created = await submit({ action: 'create', villageId, data: item({ name: 'Rejected Item', category: 'other' }) });

        const res = await request(app)
            .patch(`/api/v1/cultural-item-requests/${created.body.data.id}/reject`)
            .set(auth(adminToken))
            .send({ reviewNote: 'Not enough evidence' });

        expect(res.status).toBe(200);

        const list = await request(app).get(`${itemsUrl()}?search=rejected`);
        expect(list.body.data).toHaveLength(0);

        const history = db.select().from(culturalItemRequestHistory).all();
        expect(history.some((h) => h.decision === 'rejected')).toBe(true);
    });

    it('fails approval with 409 when the change would create a duplicate, and keeps the request', async () => {
        await submit({ action: 'create', villageId, data: item({ name: 'Pottery', category: 'craft' }) });
        const [dup] = await pending();

        const res = await request(app)
            .patch(`/api/v1/cultural-item-requests/${dup.id}/approve`)
            .set(auth(adminToken))
            .send({});

        expect(res.status).toBe(409);
        expect(await pending()).toHaveLength(1);
    });

    it('approves an update and a delete request', async () => {
        const list = await request(app).get(`${itemsUrl()}?search=harvest`);
        const target = list.body.data[0];

        const upd = await submit({
            action: 'update',
            villageId,
            culturalItemId: target.id,
            data: { name: 'Olive Harvest', description: 'Harvested in October', category: 'agricultural_practice' },
        });
        await request(app).patch(`/api/v1/cultural-item-requests/${upd.body.data.id}/approve`).set(auth(adminToken)).send({});

        const after = await request(app).get(`${itemsUrl()}/${target.id}`);
        expect(after.body.data.description).toBe('Harvested in October');

        const del = await submit({ action: 'delete', villageId, culturalItemId: target.id });
        await request(app).patch(`/api/v1/cultural-item-requests/${del.body.data.id}/approve`).set(auth(adminToken)).send({});

        const gone = await request(app).get(`${itemsUrl()}/${target.id}`);
        expect(gone.status).toBe(404);
    });
});

describe('Cultural items: village deletion', () => {
    it('removes the items with the village but keeps the history', async () => {
        const historyBefore = db.select().from(culturalItemRequestHistory).all().length;

        const del = await request(app).delete(`/api/v1/villages/${villageId}`).set(auth(adminToken));
        expect(del.status).toBe(200);

        expect(db.select().from(culturalItems).all()).toHaveLength(0);
        expect(db.select().from(culturalItemRequestHistory).all()).toHaveLength(historyBefore);
    });
});
