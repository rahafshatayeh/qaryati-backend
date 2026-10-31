const request = require('supertest');
const app = require('../app');
const { db } = require('../db');
const { historicalEvents, historicalEventRequestHistory } = require('../db/HistoryAndHeritage.schema');
const { createAdminToken, createUserToken } = require('./helpers');

let adminToken;
let userToken;
let villageId;

const auth = (token) => ({ Authorization: `Bearer ${token}` });
const eventsUrl = () => `/api/v1/villages/${villageId}/events`;

const createEvent = (body) => request(app).post(eventsUrl()).set(auth(adminToken)).send(body);
const submit = (body) =>
    request(app).post('/api/v1/historical-event-requests').set(auth(userToken)).send(body);
const pending = async () => {
    const res = await request(app).get('/api/v1/historical-event-requests').set(auth(adminToken));
    return res.body.data;
};

beforeAll(async () => {
    adminToken = await createAdminToken();
    userToken = await createUserToken();

    const res = await request(app)
        .post('/api/v1/villages')
        .set(auth(adminToken))
        .send({ currentName: 'Event Village', governorate: 'Nablus' });

    villageId = res.body.id;
});

describe('Historical events: admin create', () => {
    it('creates an event (201)', async () => {
        const res = await createEvent({
            title: 'Ottoman census',
            description: 'First recorded census',
            eventYear: 1596,
            source: 'Ottoman tax registers',
        });

        expect(res.status).toBe(201);
        expect(res.body.data.eventYear).toBe(1596);
        expect(res.body.data.villageId).toBe(villageId);
    });

    it('rejects without a token (401)', async () => {
        const res = await request(app).post(eventsUrl()).send({ title: 'x', eventYear: 1900 });
        expect(res.status).toBe(401);
    });

    it('forbids a normal user (403)', async () => {
        const res = await request(app)
            .post(eventsUrl())
            .set(auth(userToken))
            .send({ title: 'x', eventYear: 1900 });

        expect(res.status).toBe(403);
    });

    it('rejects a missing title (400)', async () => {
        const res = await createEvent({ eventYear: 1900 });
        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_FAILED');
    });

    it('rejects an invalid year (400)', async () => {
        expect((await createEvent({ title: 'Future', eventYear: 3000 })).status).toBe(400);
        expect((await createEvent({ title: 'Zero', eventYear: 0 })).status).toBe(400);
        expect((await createEvent({ title: 'Text', eventYear: 'abc' })).status).toBe(400);
    });

    it('rejects the same title and year, ignoring case (409)', async () => {
        const res = await createEvent({ title: 'ottoman census', eventYear: 1596 });

        expect(res.status).toBe(409);
        expect(res.body.code).toBe('HISTORICAL_EVENT_ALREADY_EXISTS');
    });

    it('allows the same title in a different year (201)', async () => {
        const res = await createEvent({ title: 'Ottoman census', eventYear: 1600 });
        expect(res.status).toBe(201);
    });

    it('returns 404 for a missing village', async () => {
        const res = await request(app)
            .post('/api/v1/villages/99999/events')
            .set(auth(adminToken))
            .send({ title: 'Orphan', eventYear: 1900 });

        expect(res.status).toBe(404);
    });
});

describe('Historical events: read (timeline)', () => {
    beforeAll(async () => {
        await createEvent({ title: 'British Mandate begins', eventYear: 1920 });
        await createEvent({ title: 'Nakba', eventYear: 1948 });
    });

    it('lists events without a token, oldest first by default', async () => {
        const res = await request(app).get(eventsUrl());

        expect(res.status).toBe(200);
        expect(res.body.data.map((e) => e.eventYear)).toEqual([1596, 1600, 1920, 1948]);
        expect(res.body.pagination.total).toBe(4);
    });

    it('sorts newest first', async () => {
        const res = await request(app).get(`${eventsUrl()}?sortBy=eventYear&order=desc`);
        expect(res.body.data[0].eventYear).toBe(1948);
    });

    it('filters by year range', async () => {
        const res = await request(app).get(`${eventsUrl()}?fromYear=1900&toYear=1930`);

        expect(res.body.data).toHaveLength(1);
        expect(res.body.data[0].title).toBe('British Mandate begins');
    });

    it('searches by title', async () => {
        const res = await request(app).get(`${eventsUrl()}?search=nakba`);
        expect(res.body.data).toHaveLength(1);
    });

    it('paginates', async () => {
        const res = await request(app).get(`${eventsUrl()}?page=2&limit=3`);

        expect(res.body.data).toHaveLength(1);
        expect(res.body.pagination.totalPages).toBe(2);
    });

    it('rejects an invalid query (400)', async () => {
        const res = await request(app).get(`${eventsUrl()}?fromYear=abc`);
        expect(res.status).toBe(400);
    });

    it('gets one event, and returns 404 for a missing one', async () => {
        const list = await request(app).get(eventsUrl());

        const ok = await request(app).get(`${eventsUrl()}/${list.body.data[0].id}`);
        expect(ok.status).toBe(200);

        const missing = await request(app).get(`${eventsUrl()}/99999`);
        expect(missing.status).toBe(404);
        expect(missing.body.code).toBe('HISTORICAL_EVENT_NOT_FOUND');
    });
});

describe('Historical events: admin update and delete', () => {
    let eventId;

    beforeAll(async () => {
        const res = await createEvent({ title: 'Temp event', eventYear: 1967 });
        eventId = res.body.data.id;
    });

    it('updates an event (200)', async () => {
        const res = await request(app)
            .put(`${eventsUrl()}/${eventId}`)
            .set(auth(adminToken))
            .send({ title: 'Temp event', description: 'Now described', eventYear: 1967 });

        expect(res.status).toBe(200);
        expect(res.body.data.description).toBe('Now described');
    });

    it('rejects a change that duplicates another event (409)', async () => {
        const res = await request(app)
            .put(`${eventsUrl()}/${eventId}`)
            .set(auth(adminToken))
            .send({ title: 'Nakba', eventYear: 1948 });

        expect(res.status).toBe(409);
    });

    it('forbids a normal user from updating (403)', async () => {
        const res = await request(app)
            .put(`${eventsUrl()}/${eventId}`)
            .set(auth(userToken))
            .send({ title: 'Hacked', eventYear: 1967 });

        expect(res.status).toBe(403);
    });

    it('returns 404 when updating a missing event', async () => {
        const res = await request(app)
            .put(`${eventsUrl()}/99999`)
            .set(auth(adminToken))
            .send({ title: 'x', eventYear: 1900 });

        expect(res.status).toBe(404);
    });

    it('logs direct admin changes to history', () => {
        const rows = db.select().from(historicalEventRequestHistory).all();
        const direct = rows.filter((r) => r.reviewNote === 'Direct admin change');

        expect(direct.length).toBeGreaterThanOrEqual(2);
        expect(direct.some((r) => r.action === 'update' && r.previousData)).toBe(true);
    });

    it('deletes an event (200) and then it is gone (404)', async () => {
        const del = await request(app).delete(`${eventsUrl()}/${eventId}`).set(auth(adminToken));
        expect(del.status).toBe(200);

        const get = await request(app).get(`${eventsUrl()}/${eventId}`);
        expect(get.status).toBe(404);
    });
});

describe('Historical events: change requests', () => {
    it('rejects without a token (401)', async () => {
        const res = await request(app)
            .post('/api/v1/historical-event-requests')
            .send({ action: 'create', villageId, data: { title: 'x', eventYear: 1900 } });

        expect(res.status).toBe(401);
    });

    it('accepts a create request (201)', async () => {
        const res = await submit({
            action: 'create',
            villageId,
            data: { title: 'First school opened', eventYear: 1935, source: 'Elders interview' },
        });

        expect(res.status).toBe(201);
        expect(res.body.data.historicalEventId).toBeNull();
    });

    it('returns 400 for invalid data', async () => {
        const res = await submit({ action: 'create', villageId, data: { title: 'x', eventYear: 3000 } });
        expect(res.status).toBe(400);
    });

    it('returns 400 when update has no historicalEventId', async () => {
        const res = await submit({ action: 'update', villageId, data: { title: 'x', eventYear: 1900 } });
        expect(res.status).toBe(400);
    });

    it('returns 404 for a missing target event', async () => {
        const res = await submit({ action: 'delete', villageId, historicalEventId: 99999 });
        expect(res.status).toBe(404);
    });

    it('lists only my requests', async () => {
        const res = await request(app).get('/api/v1/historical-event-requests/mine').set(auth(userToken));

        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(1);
    });

    it('forbids a normal user from listing or approving (403)', async () => {
        const list = await request(app).get('/api/v1/historical-event-requests').set(auth(userToken));
        expect(list.status).toBe(403);

        const approve = await request(app)
            .patch('/api/v1/historical-event-requests/1/approve')
            .set(auth(userToken))
            .send({});
        expect(approve.status).toBe(403);
    });
});

describe('Historical events: review', () => {
    it('approves a create request: applies it, logs it, removes it from pending', async () => {
        const [req1] = await pending();

        const res = await request(app)
            .patch(`/api/v1/historical-event-requests/${req1.id}/approve`)
            .set(auth(adminToken))
            .send({ reviewNote: 'Verified' });

        expect(res.status).toBe(200);
        expect(await pending()).toHaveLength(0);

        const list = await request(app).get(`${eventsUrl()}?search=school`);
        expect(list.body.data).toHaveLength(1);

        const history = db.select().from(historicalEventRequestHistory).all();
        expect(history.some((h) => h.decision === 'approved' && h.reviewNote === 'Verified')).toBe(true);
    });

    it('returns 404 when reviewing the same request twice', async () => {
        const res = await request(app)
            .patch('/api/v1/historical-event-requests/1/approve')
            .set(auth(adminToken))
            .send({});

        expect(res.status).toBe(404);
        expect(res.body.code).toBe('REQUEST_NOT_FOUND');
    });

    it('rejects a request: nothing is applied, but it is logged', async () => {
        const created = await submit({
            action: 'create',
            villageId,
            data: { title: 'Rejected event', eventYear: 1990 },
        });

        const res = await request(app)
            .patch(`/api/v1/historical-event-requests/${created.body.data.id}/reject`)
            .set(auth(adminToken))
            .send({ reviewNote: 'No source' });

        expect(res.status).toBe(200);

        const list = await request(app).get(`${eventsUrl()}?search=rejected`);
        expect(list.body.data).toHaveLength(0);

        const history = db.select().from(historicalEventRequestHistory).all();
        expect(history.some((h) => h.decision === 'rejected')).toBe(true);
    });

    it('fails approval with 409 when the change would create a duplicate, and keeps the request', async () => {
        await submit({ action: 'create', villageId, data: { title: 'Nakba', eventYear: 1948 } });
        const [dup] = await pending();

        const res = await request(app)
            .patch(`/api/v1/historical-event-requests/${dup.id}/approve`)
            .set(auth(adminToken))
            .send({});

        expect(res.status).toBe(409);
        expect(await pending()).toHaveLength(1);
    });

    it('approves an update and a delete request', async () => {
        const list = await request(app).get(`${eventsUrl()}?search=mandate`);
        const target = list.body.data[0];

        const upd = await submit({
            action: 'update',
            villageId,
            historicalEventId: target.id,
            data: { title: 'British Mandate begins', description: 'League of Nations mandate', eventYear: 1920 },
        });
        await request(app)
            .patch(`/api/v1/historical-event-requests/${upd.body.data.id}/approve`)
            .set(auth(adminToken))
            .send({});

        const after = await request(app).get(`${eventsUrl()}/${target.id}`);
        expect(after.body.data.description).toBe('League of Nations mandate');

        const del = await submit({ action: 'delete', villageId, historicalEventId: target.id });
        await request(app)
            .patch(`/api/v1/historical-event-requests/${del.body.data.id}/approve`)
            .set(auth(adminToken))
            .send({});

        const gone = await request(app).get(`${eventsUrl()}/${target.id}`);
        expect(gone.status).toBe(404);
    });
});

describe('Historical events: village deletion', () => {
    it('removes the events with the village but keeps the history', async () => {
        const historyBefore = db.select().from(historicalEventRequestHistory).all().length;

        const del = await request(app).delete(`/api/v1/villages/${villageId}`).set(auth(adminToken));
        expect(del.status).toBe(200);

        expect(db.select().from(historicalEvents).all()).toHaveLength(0);
        expect(db.select().from(historicalEventRequestHistory).all()).toHaveLength(historyBefore);
    });
});
