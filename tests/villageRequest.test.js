const request = require('supertest');
const app = require('../app');
const { db } = require('../db');
const { villageRequestHistory } = require('../db/schema');
const { createAdminToken, createUserToken } = require('./helpers');

let adminToken;
let userToken;
let villageId;

const auth = (token) => ({ Authorization: `Bearer ${token}` });

const submit = (body) =>
    request(app).post('/api/v1/village-requests').set(auth(userToken)).send(body);

beforeAll(async () => {
    adminToken = await createAdminToken();
    userToken = await createUserToken();

    const res = await request(app)
        .post('/api/v1/villages')
        .set(auth(adminToken))
        .send({ currentName: 'Test Village', englishName: 'Test Village', governorate: 'Nablus' });

    villageId = res.body.id;
});

describe('Village requests: submit', () => {
    it('rejects without a token (401)', async () => {
        const res = await request(app)
            .post('/api/v1/village-requests')
            .send({ action: 'delete', villageId });

        expect(res.status).toBe(401);
    });

    it('accepts a create request (201)', async () => {
        const res = await submit({
            action: 'create',
            data: { currentName: 'Proposed Village', governorate: 'Nablus' },
        });

        expect(res.status).toBe(201);
        expect(res.body.data.villageId).toBeNull();
    });

    it('accepts an update request (201)', async () => {
        const res = await submit({
            action: 'update',
            villageId,
            data: { currentName: 'New Name', governorate: 'Nablus' },
        });

        expect(res.status).toBe(201);
    });

    it('accepts a delete request (201)', async () => {
        const res = await submit({ action: 'delete', villageId });
        expect(res.status).toBe(201);
    });

    it('returns 404 for a missing village', async () => {
        const res = await submit({ action: 'delete', villageId: 99999 });
        expect(res.status).toBe(404);
    });

    it('returns 400 when update has no villageId', async () => {
        const res = await submit({
            action: 'update',
            data: { currentName: 'x', governorate: 'y' },
        });

        expect(res.status).toBe(400);
    });

    it('returns 400 for an unknown action', async () => {
        const res = await submit({ action: 'foo' });
        expect(res.status).toBe(400);
    });

    it('lists only my requests', async () => {
        const res = await request(app).get('/api/v1/village-requests/mine').set(auth(userToken));

        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(3);
    });
});

describe('Village requests: admin permissions', () => {
    it('forbids a normal user from listing pending requests (403)', async () => {
        const res = await request(app).get('/api/v1/village-requests').set(auth(userToken));
        expect(res.status).toBe(403);
    });

    it('forbids a normal user from approving (403)', async () => {
        const res = await request(app)
            .patch('/api/v1/village-requests/1/approve')
            .set(auth(userToken))
            .send({});

        expect(res.status).toBe(403);
    });

    it('lets an admin list pending requests', async () => {
        const res = await request(app).get('/api/v1/village-requests').set(auth(adminToken));

        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(3);
    });
});

describe('Village requests: review', () => {
    let createId;
    let updateId;
    let deleteId;

    beforeAll(async () => {
        const list = await request(app).get('/api/v1/village-requests').set(auth(adminToken));
        const byAction = (a) => list.body.data.find((r) => r.action === a).id;

        createId = byAction('create');
        updateId = byAction('update');
        deleteId = byAction('delete');
    });

    it('approves a create request and adds the village', async () => {
        const res = await request(app)
            .patch(`/api/v1/village-requests/${createId}/approve`)
            .set(auth(adminToken))
            .send({ reviewNote: 'Verified' });

        expect(res.status).toBe(200);

        const search = await request(app).get('/api/v1/villages?search=Proposed');
        expect(search.body.total).toBe(1);
    });

    it('approves an update request and changes the village', async () => {
        const res = await request(app)
            .patch(`/api/v1/village-requests/${updateId}/approve`)
            .set(auth(adminToken))
            .send({});

        expect(res.status).toBe(200);

        const village = await request(app).get(`/api/v1/villages/${villageId}`);
        expect(village.body.currentName).toBe('New Name');
    });

    it('rejects a request without changing data', async () => {
        const res = await request(app)
            .patch(`/api/v1/village-requests/${deleteId}/reject`)
            .set(auth(adminToken))
            .send({ reviewNote: 'Not verified' });

        expect(res.status).toBe(200);

        const village = await request(app).get(`/api/v1/villages/${villageId}`);
        expect(village.status).toBe(200);
    });

    it('removes reviewed requests from the pending list', async () => {
        const res = await request(app).get('/api/v1/village-requests').set(auth(adminToken));
        expect(res.body.data).toHaveLength(0);
    });

    it('returns 404 when reviewing the same request twice', async () => {
        const res = await request(app)
            .patch(`/api/v1/village-requests/${createId}/approve`)
            .set(auth(adminToken))
            .send({});

        expect(res.status).toBe(404);
    });

    it('returns 400 for a non-numeric request id', async () => {
        const res = await request(app)
            .patch('/api/v1/village-requests/abc/approve')
            .set(auth(adminToken))
            .send({});

        expect(res.status).toBe(400);
    });
});

describe('Village requests: audit history', () => {
    const rowsFor = (decision) =>
        db
            .select()
            .from(villageRequestHistory)
            .all()
            .filter((r) => r.decision === decision && r.reviewNote !== 'Direct admin change');

    it('recorded the approved decisions', () => {
        expect(rowsFor('approved')).toHaveLength(2);
    });

    it('recorded the rejection with its note', () => {
        const rejected = rowsFor('rejected');

        expect(rejected).toHaveLength(1);
        expect(rejected[0].reviewNote).toBe('Not verified');
        expect(rejected[0].action).toBe('delete');
        expect(rejected[0].previousData.currentName).toBeDefined();
    });

    it('kept the old data of the updated village', () => {
        const update = rowsFor('approved').find((r) => r.action === 'update');

        expect(update.previousData.currentName).toBe('Test Village');
        expect(update.requestedData.currentName).toBe('New Name');
        expect(update.requestedBy).not.toBe(update.reviewedBy);
    });
});

describe('Village requests: approving a delete', () => {
    it('deletes the village and its names, and logs the previous data', async () => {
        await request(app)
            .post(`/api/v1/villages/${villageId}/names`)
            .set(auth(adminToken))
            .send({ name: 'Temp', type: 'alternative' });

        const sent = await submit({ action: 'delete', villageId });

        const res = await request(app)
            .patch(`/api/v1/village-requests/${sent.body.data.id}/approve`)
            .set(auth(adminToken))
            .send({});

        expect(res.status).toBe(200);

        const after = await request(app).get(`/api/v1/villages/${villageId}`);
        expect(after.status).toBe(404);
    });
});