const request = require('supertest');
const app = require('../app');
const { db } = require('../db');
const { villageNameRequestHistory } = require('../db/schema');
const { createAdminToken, createUserToken } = require('./helpers');

let adminToken;
let userToken;
let villageId;
let editNameId;
let deleteNameId;

const auth = (token) => ({ Authorization: `Bearer ${token}` });

const submit = (body) =>
    request(app).post('/api/v1/village-name-requests').set(auth(userToken)).send(body);

const addName = async (name, type) => {
    const res = await request(app)
        .post(`/api/v1/villages/${villageId}/names`)
        .set(auth(adminToken))
        .send({ name, type });
    return res.body.data.id;
};

beforeAll(async () => {
    adminToken = await createAdminToken();
    userToken = await createUserToken();

    const res = await request(app)
        .post('/api/v1/villages')
        .set(auth(adminToken))
        .send({ currentName: 'Names Village', englishName: 'Names Village', governorate: 'Nablus' });

    villageId = res.body.id;
    editNameId = await addName('Old Name One', 'historical');
    deleteNameId = await addName('Old Name Two', 'alternative');
});

describe('Village name requests: submit', () => {
    it('rejects without a token (401)', async () => {
        const res = await request(app)
            .post('/api/v1/village-name-requests')
            .send({ action: 'create', villageId, data: { name: 'x', type: 'alternative' } });

        expect(res.status).toBe(401);
    });

    it('accepts a create request (201)', async () => {
        const res = await submit({
            action: 'create',
            villageId,
            data: { name: 'Burqin', type: 'transliteration', source: 'Test source' },
        });

        expect(res.status).toBe(201);
        expect(res.body.data.villageNameId).toBeNull();
    });

    it('accepts an update request (201)', async () => {
        const res = await submit({
            action: 'update',
            villageId,
            villageNameId: editNameId,
            data: { name: 'Old Name One Edited', type: 'historical' },
        });

        expect(res.status).toBe(201);
    });

    it('accepts a delete request (201)', async () => {
        const res = await submit({ action: 'delete', villageId, villageNameId: deleteNameId });
        expect(res.status).toBe(201);
    });

    it('accepts one more create request to be rejected later (201)', async () => {
        const res = await submit({
            action: 'create',
            villageId,
            data: { name: 'Wrong Name', type: 'alternative' },
        });

        expect(res.status).toBe(201);
    });

    it('returns 404 for a missing village', async () => {
        const res = await submit({
            action: 'create',
            villageId: 99999,
            data: { name: 'x', type: 'alternative' },
        });

        expect(res.status).toBe(404);
    });

    it('returns 404 for a missing name', async () => {
        const res = await submit({
            action: 'update',
            villageId,
            villageNameId: 99999,
            data: { name: 'x', type: 'alternative' },
        });

        expect(res.status).toBe(404);
    });

    it('returns 400 when update has no villageNameId', async () => {
        const res = await submit({
            action: 'update',
            villageId,
            data: { name: 'x', type: 'alternative' },
        });

        expect(res.status).toBe(400);
    });

    it('returns 400 for an invalid type', async () => {
        const res = await submit({
            action: 'create',
            villageId,
            data: { name: 'x', type: 'former' },
        });

        expect(res.status).toBe(400);
    });

    it('returns 400 for an unknown action', async () => {
        const res = await submit({ action: 'foo' });
        expect(res.status).toBe(400);
    });

    it('lists only my requests', async () => {
        const res = await request(app)
            .get('/api/v1/village-name-requests/mine')
            .set(auth(userToken));

        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(4);
    });
});

describe('Village name requests: admin permissions', () => {
    it('forbids a normal user from listing pending requests (403)', async () => {
        const res = await request(app).get('/api/v1/village-name-requests').set(auth(userToken));
        expect(res.status).toBe(403);
    });

    it('forbids a normal user from approving (403)', async () => {
        const res = await request(app)
            .patch('/api/v1/village-name-requests/1/approve')
            .set(auth(userToken))
            .send({});

        expect(res.status).toBe(403);
    });

    it('lets an admin list pending requests', async () => {
        const res = await request(app).get('/api/v1/village-name-requests').set(auth(adminToken));

        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(4);
    });
});

describe('Village name requests: review', () => {
    let createId;
    let updateId;
    let deleteId;
    let rejectId;

    beforeAll(async () => {
        const list = await request(app)
            .get('/api/v1/village-name-requests')
            .set(auth(adminToken));

        const all = list.body.data;
        createId = all.find((r) => r.action === 'create' && r.name === 'Burqin').id;
        rejectId = all.find((r) => r.action === 'create' && r.name === 'Wrong Name').id;
        updateId = all.find((r) => r.action === 'update').id;
        deleteId = all.find((r) => r.action === 'delete').id;
    });

    const names = async () => {
        const res = await request(app).get(`/api/v1/villages/${villageId}/names`);
        return res.body.data.map((n) => n.name);
    };

    it('approves a create request and adds the name', async () => {
        const res = await request(app)
            .patch(`/api/v1/village-name-requests/${createId}/approve`)
            .set(auth(adminToken))
            .send({ reviewNote: 'Verified' });

        expect(res.status).toBe(200);
        expect(await names()).toContain('Burqin');
    });

    it('approves an update request and changes the name', async () => {
        const res = await request(app)
            .patch(`/api/v1/village-name-requests/${updateId}/approve`)
            .set(auth(adminToken))
            .send({});

        expect(res.status).toBe(200);
        expect(await names()).toContain('Old Name One Edited');
    });

    it('approves a delete request and removes the name', async () => {
        const res = await request(app)
            .patch(`/api/v1/village-name-requests/${deleteId}/approve`)
            .set(auth(adminToken))
            .send({});

        expect(res.status).toBe(200);
        expect(await names()).not.toContain('Old Name Two');
    });

    it('rejects a request without changing data', async () => {
        const res = await request(app)
            .patch(`/api/v1/village-name-requests/${rejectId}/reject`)
            .set(auth(adminToken))
            .send({ reviewNote: 'Not verified' });

        expect(res.status).toBe(200);
        expect(await names()).not.toContain('Wrong Name');
    });

    it('removes reviewed requests from the pending list', async () => {
        const res = await request(app).get('/api/v1/village-name-requests').set(auth(adminToken));
        expect(res.body.data).toHaveLength(0);
    });

    it('returns 404 when reviewing the same request twice', async () => {
        const res = await request(app)
            .patch(`/api/v1/village-name-requests/${createId}/approve`)
            .set(auth(adminToken))
            .send({});

        expect(res.status).toBe(404);
    });

    it('returns 400 for a non-numeric request id', async () => {
        const res = await request(app)
            .patch('/api/v1/village-name-requests/abc/approve')
            .set(auth(adminToken))
            .send({});

        expect(res.status).toBe(400);
    });
});

describe('Village name requests: audit history', () => {
    const reviewed = () =>
        db
            .select()
            .from(villageNameRequestHistory)
            .all()
            .filter((r) => r.reviewNote !== 'Direct admin change');

    it('recorded the three approved decisions', () => {
        const approved = reviewed().filter((r) => r.decision === 'approved');
        expect(approved).toHaveLength(3);
    });

    it('recorded the rejection with its note', () => {
        const rejected = reviewed().filter((r) => r.decision === 'rejected');

        expect(rejected).toHaveLength(1);
        expect(rejected[0].reviewNote).toBe('Not verified');
        expect(rejected[0].requestedData.name).toBe('Wrong Name');
    });

    it('kept the old data of the updated name', () => {
        const update = reviewed().find((r) => r.action === 'update');

        expect(update.previousData.name).toBe('Old Name One');
        expect(update.requestedData.name).toBe('Old Name One Edited');
        expect(update.requestedBy).not.toBe(update.reviewedBy);
    });

    it('kept the data of the deleted name', () => {
        const del = reviewed().find((r) => r.action === 'delete');

        expect(del.previousData.name).toBe('Old Name Two');
        expect(del.requestedData).toBeNull();
    });
});

describe('Village name requests: conflicts', () => {
    it('returns 404 on approval when the village was deleted meanwhile', async () => {
        const sent = await submit({
            action: 'create',
            villageId,
            data: { name: 'Late Name', type: 'alternative' },
        });
        const requestId = sent.body.data.id;

        await request(app).delete(`/api/v1/villages/${villageId}`).set(auth(adminToken));

        const res = await request(app)
            .patch(`/api/v1/village-name-requests/${requestId}/approve`)
            .set(auth(adminToken))
            .send({});

        expect(res.status).toBe(404);
    });
});