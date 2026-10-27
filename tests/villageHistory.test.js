const request = require('supertest');
const app = require('../app');
const { db } = require('../db');
const { villageHistories, villageHistoryRequestHistory } = require('../db/HistoryAndHeritage.schema');
const { createAdminToken, createUserToken } = require('./helpers');

let adminToken;
let userToken;
let villageId;

const auth = (token) => ({ Authorization: `Bearer ${token}` });
const historyUrl = () => `/api/v1/villages/${villageId}/history`;

const saveHistory = (body) => request(app).put(historyUrl()).set(auth(adminToken)).send(body);
const submit = (body) =>
    request(app).post('/api/v1/village-history-requests').set(auth(userToken)).send(body);
const approve = (id) =>
    request(app).patch(`/api/v1/village-history-requests/${id}/approve`).set(auth(adminToken)).send({});
const pending = async () => {
    const res = await request(app).get('/api/v1/village-history-requests').set(auth(adminToken));
    return res.body.data;
};

beforeAll(async () => {
    adminToken = await createAdminToken();
    userToken = await createUserToken();

    const res = await request(app)
        .post('/api/v1/villages')
        .set(auth(adminToken))
        .send({ currentName: 'History Village', governorate: 'Nablus' });

    villageId = res.body.id;
});

describe('Village history: read', () => {
    it('returns 404 when the village has no overview yet', async () => {
        const res = await request(app).get(historyUrl());

        expect(res.status).toBe(404);
        expect(res.body.code).toBe('VILLAGE_HISTORY_NOT_FOUND');
    });

    it('returns 404 for a missing village', async () => {
        const res = await request(app).get('/api/v1/villages/99999/history');

        expect(res.status).toBe(404);
        expect(res.body.code).toBe('VILLAGE_NOT_FOUND');
    });

    it('returns 400 for an invalid village id', async () => {
        const res = await request(app).get('/api/v1/villages/abc/history');
        expect(res.status).toBe(400);
    });
});

describe('Village history: admin save', () => {
    it('creates the overview on the first PUT (201)', async () => {
        const res = await saveHistory({ overview: 'The village was founded long ago.', source: 'Local archive' });

        expect(res.status).toBe(201);
        expect(res.body.data.villageId).toBe(villageId);
    });

    it('updates the same overview on the next PUT (200), keeping one row per village', async () => {
        const res = await saveHistory({ overview: 'Updated overview.' });

        expect(res.status).toBe(200);
        expect(db.select().from(villageHistories).all()).toHaveLength(1);
    });

    it('is readable without a token', async () => {
        const res = await request(app).get(historyUrl());

        expect(res.status).toBe(200);
        expect(res.body.data.overview).toBe('Updated overview.');
    });

    it('rejects without a token (401)', async () => {
        const res = await request(app).put(historyUrl()).send({ overview: 'x' });
        expect(res.status).toBe(401);
    });

    it('forbids a normal user (403)', async () => {
        const res = await request(app).put(historyUrl()).set(auth(userToken)).send({ overview: 'x' });
        expect(res.status).toBe(403);
    });

    it('rejects an empty overview (400)', async () => {
        const res = await saveHistory({ overview: '   ' });

        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_FAILED');
    });

    it('rejects a too long overview (400)', async () => {
        const res = await saveHistory({ overview: 'a'.repeat(10001) });
        expect(res.status).toBe(400);
    });

    it('logs direct admin changes to history', () => {
        const rows = db.select().from(villageHistoryRequestHistory).all();
        const direct = rows.filter((r) => r.reviewNote === 'Direct admin change');

        expect(direct.map((r) => r.action)).toEqual(['create', 'update']);
        expect(direct[1].previousData.overview).toBe('The village was founded long ago.');
    });
});

describe('Village history: change requests', () => {
    it('rejects without a token (401)', async () => {
        const res = await request(app)
            .post('/api/v1/village-history-requests')
            .send({ action: 'delete', villageId });

        expect(res.status).toBe(401);
    });

    it('rejects a create request when an overview already exists (409)', async () => {
        const res = await submit({ action: 'create', villageId, data: { overview: 'Another one' } });

        expect(res.status).toBe(409);
        expect(res.body.code).toBe('VILLAGE_HISTORY_ALREADY_EXISTS');
    });

    it('returns 400 when an update has no data', async () => {
        const res = await submit({ action: 'update', villageId });
        expect(res.status).toBe(400);
    });

    it('returns 404 for a missing village', async () => {
        const res = await submit({ action: 'delete', villageId: 99999 });
        expect(res.status).toBe(404);
    });

    it('accepts an update request (201)', async () => {
        const res = await submit({
            action: 'update',
            villageId,
            data: { overview: 'Proposed overview', source: 'Elders interview' },
        });

        expect(res.status).toBe(201);
        expect(res.body.data.villageHistoryId).not.toBeNull();
    });

    it('lists only my requests', async () => {
        const res = await request(app).get('/api/v1/village-history-requests/mine').set(auth(userToken));

        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(1);
    });

    it('forbids a normal user from listing or approving (403)', async () => {
        const list = await request(app).get('/api/v1/village-history-requests').set(auth(userToken));
        expect(list.status).toBe(403);

        const res = await request(app)
            .patch('/api/v1/village-history-requests/1/approve')
            .set(auth(userToken))
            .send({});
        expect(res.status).toBe(403);
    });
});

describe('Village history: review', () => {
    it('approves an update request: applies it, logs it, removes it from pending', async () => {
        const [req1] = await pending();

        const res = await request(app)
            .patch(`/api/v1/village-history-requests/${req1.id}/approve`)
            .set(auth(adminToken))
            .send({ reviewNote: 'Verified' });

        expect(res.status).toBe(200);
        expect(await pending()).toHaveLength(0);

        const read = await request(app).get(historyUrl());
        expect(read.body.data.overview).toBe('Proposed overview');
        expect(read.body.data.source).toBe('Elders interview');

        const history = db.select().from(villageHistoryRequestHistory).all();
        expect(history.some((h) => h.decision === 'approved' && h.reviewNote === 'Verified')).toBe(true);
    });

    it('returns 404 when reviewing the same request twice', async () => {
        const res = await approve(1);

        expect(res.status).toBe(404);
        expect(res.body.code).toBe('REQUEST_NOT_FOUND');
    });

    it('rejects a request: nothing is applied, but it is logged', async () => {
        const created = await submit({ action: 'update', villageId, data: { overview: 'Rejected text' } });

        const res = await request(app)
            .patch(`/api/v1/village-history-requests/${created.body.data.id}/reject`)
            .set(auth(adminToken))
            .send({ reviewNote: 'No source' });

        expect(res.status).toBe(200);

        const read = await request(app).get(historyUrl());
        expect(read.body.data.overview).toBe('Proposed overview');

        const history = db.select().from(villageHistoryRequestHistory).all();
        expect(history.some((h) => h.decision === 'rejected')).toBe(true);
    });

    it('approves a delete request, then an update request fails with 404', async () => {
        const del = await submit({ action: 'delete', villageId });
        expect((await approve(del.body.data.id)).status).toBe(200);

        expect((await request(app).get(historyUrl())).status).toBe(404);

        const upd = await submit({ action: 'update', villageId, data: { overview: 'x' } });
        expect(upd.status).toBe(404);
    });

    it('approves a create request, and fails with 409 if another one was created meanwhile', async () => {
        const first = await submit({ action: 'create', villageId, data: { overview: 'First proposal' } });
        const second = await submit({ action: 'create', villageId, data: { overview: 'Second proposal' } });

        expect((await approve(first.body.data.id)).status).toBe(200);

        const res = await approve(second.body.data.id);
        expect(res.status).toBe(409);
        expect(await pending()).toHaveLength(1);

        const read = await request(app).get(historyUrl());
        expect(read.body.data.overview).toBe('First proposal');
    });
});

describe('Village history: admin delete and village deletion', () => {
    it('deletes the overview (200), then returns 404', async () => {
        const del = await request(app).delete(historyUrl()).set(auth(adminToken));
        expect(del.status).toBe(200);

        const again = await request(app).delete(historyUrl()).set(auth(adminToken));
        expect(again.status).toBe(404);
    });

    it('removes the overview with the village but keeps the history', async () => {
        await saveHistory({ overview: 'Last text' });
        const historyBefore = db.select().from(villageHistoryRequestHistory).all().length;

        const del = await request(app).delete(`/api/v1/villages/${villageId}`).set(auth(adminToken));
        expect(del.status).toBe(200);

        expect(db.select().from(villageHistories).all()).toHaveLength(0);
        expect(db.select().from(villageHistoryRequestHistory).all()).toHaveLength(historyBefore);
    });
});
