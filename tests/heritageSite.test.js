const request = require('supertest');
const app = require('../app');
const { db } = require('../db');
const { heritageSites, heritageSiteRequestHistory } = require('../db/HistoryAndHeritage.schema');
const { createAdminToken, createUserToken } = require('./helpers');

let adminToken;
let userToken;
let villageId;

const auth = (token) => ({ Authorization: `Bearer ${token}` });
const sitesUrl = () => `/api/v1/villages/${villageId}/heritage-sites`;
const site = (overrides = {}) => ({ name: 'Ain Al-Balad', type: 'spring', ...overrides });

const createSite = (body) => request(app).post(sitesUrl()).set(auth(adminToken)).send(body);
const submit = (body) =>
    request(app).post('/api/v1/heritage-site-requests').set(auth(userToken)).send(body);

beforeAll(async () => {
    adminToken = await createAdminToken();
    userToken = await createUserToken();

    const res = await request(app)
        .post('/api/v1/villages')
        .set(auth(adminToken))
        .send({ currentName: 'Heritage Village', governorate: 'Nablus' });

    villageId = res.body.id;
});

describe('Heritage sites: admin create', () => {
    it('creates a site (201)', async () => {
        const res = await createSite(site({ description: 'Old spring', source: 'Local survey' }));

        expect(res.status).toBe(201);
        expect(res.body.data.name).toBe('Ain Al-Balad');
        expect(res.body.data.villageId).toBe(villageId);
    });

    it('rejects without a token (401)', async () => {
        const res = await request(app).post(sitesUrl()).send(site({ name: 'No Token' }));
        expect(res.status).toBe(401);
    });

    it('forbids a normal user (403)', async () => {
        const res = await request(app).post(sitesUrl()).set(auth(userToken)).send(site({ name: 'User' }));
        expect(res.status).toBe(403);
    });

    it('rejects an unknown type (400)', async () => {
        const res = await createSite(site({ name: 'Castle', type: 'castle' }));
        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_FAILED');
    });

    it('rejects a missing name (400)', async () => {
        const res = await createSite({ type: 'spring' });
        expect(res.status).toBe(400);
    });

    it('rejects a duplicate name in the same village, ignoring case (409)', async () => {
        const res = await createSite(site({ name: 'ain al-balad' }));
        expect(res.status).toBe(409);
        expect(res.body.code).toBe('HERITAGE_SITE_ALREADY_EXISTS');
    });

    it('returns 404 for a missing village', async () => {
        const res = await request(app)
            .post('/api/v1/villages/99999/heritage-sites')
            .set(auth(adminToken))
            .send(site({ name: 'Orphan' }));

        expect(res.status).toBe(404);
    });
});

describe('Heritage sites: read', () => {
    beforeAll(async () => {
        await createSite({ name: 'Old Mosque', type: 'religious_site' });
        await createSite({ name: 'East Viewpoint', type: 'viewpoint' });
    });

    it('lists sites without a token (200)', async () => {
        const res = await request(app).get(sitesUrl());

        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(3);
        expect(res.body.pagination.total).toBe(3);
    });

    it('paginates', async () => {
        const res = await request(app).get(`${sitesUrl()}?page=2&limit=2`);

        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(1);
        expect(res.body.pagination.totalPages).toBe(2);
    });

    it('filters by type', async () => {
        const res = await request(app).get(`${sitesUrl()}?type=viewpoint`);

        expect(res.body.data).toHaveLength(1);
        expect(res.body.data[0].name).toBe('East Viewpoint');
    });

    it('searches by name', async () => {
        const res = await request(app).get(`${sitesUrl()}?search=mosque`);

        expect(res.body.data).toHaveLength(1);
        expect(res.body.data[0].name).toBe('Old Mosque');
    });

    it('sorts by name descending', async () => {
        const res = await request(app).get(`${sitesUrl()}?sortBy=name&order=desc`);
        const names = res.body.data.map((s) => s.name);

        expect(names).toEqual(['Old Mosque', 'East Viewpoint', 'Ain Al-Balad']);
    });

    it('rejects an invalid query (400)', async () => {
        const res = await request(app).get(`${sitesUrl()}?type=castle`);
        expect(res.status).toBe(400);
    });

    it('gets one site', async () => {
        const list = await request(app).get(sitesUrl());
        const res = await request(app).get(`${sitesUrl()}/${list.body.data[0].id}`);

        expect(res.status).toBe(200);
    });

    it('returns 404 for a missing site', async () => {
        const res = await request(app).get(`${sitesUrl()}/99999`);

        expect(res.status).toBe(404);
        expect(res.body.code).toBe('HERITAGE_SITE_NOT_FOUND');
    });
});

describe('Heritage sites: admin update and delete', () => {
    let siteId;

    beforeAll(async () => {
        const res = await createSite({ name: 'Temp Site', type: 'other' });
        siteId = res.body.data.id;
    });

    it('updates a site (200)', async () => {
        const res = await request(app)
            .put(`${sitesUrl()}/${siteId}`)
            .set(auth(adminToken))
            .send({ name: 'Temp Site', description: 'Now described', type: 'other' });

        expect(res.status).toBe(200);
        expect(res.body.data.description).toBe('Now described');
    });

    it('rejects renaming to an existing name (409)', async () => {
        const res = await request(app)
            .put(`${sitesUrl()}/${siteId}`)
            .set(auth(adminToken))
            .send({ name: 'Old Mosque', type: 'other' });

        expect(res.status).toBe(409);
    });

    it('forbids a normal user from updating (403)', async () => {
        const res = await request(app)
            .put(`${sitesUrl()}/${siteId}`)
            .set(auth(userToken))
            .send({ name: 'Hacked', type: 'other' });

        expect(res.status).toBe(403);
    });

    it('returns 404 when updating a missing site', async () => {
        const res = await request(app)
            .put(`${sitesUrl()}/99999`)
            .set(auth(adminToken))
            .send({ name: 'x', type: 'other' });

        expect(res.status).toBe(404);
    });

    it('logs direct admin changes to history', () => {
        const rows = db.select().from(heritageSiteRequestHistory).all();
        const direct = rows.filter((r) => r.reviewNote === 'Direct admin change');

        expect(direct.length).toBeGreaterThanOrEqual(2);
        expect(direct.some((r) => r.action === 'update' && r.previousData)).toBe(true);
    });

    it('deletes a site (200) and then it is gone (404)', async () => {
        const del = await request(app).delete(`${sitesUrl()}/${siteId}`).set(auth(adminToken));
        expect(del.status).toBe(200);

        const get = await request(app).get(`${sitesUrl()}/${siteId}`);
        expect(get.status).toBe(404);
    });
});

describe('Heritage sites: change requests', () => {
    it('rejects without a token (401)', async () => {
        const res = await request(app)
            .post('/api/v1/heritage-site-requests')
            .send({ action: 'create', villageId, data: site({ name: 'x' }) });

        expect(res.status).toBe(401);
    });

    it('accepts a create request (201)', async () => {
        const res = await submit({ action: 'create', villageId, data: site({ name: 'Proposed Cave', type: 'archaeological_site' }) });

        expect(res.status).toBe(201);
        expect(res.body.data.heritageSiteId).toBeNull();
    });

    it('returns 400 for invalid data', async () => {
        const res = await submit({ action: 'create', villageId, data: { name: 'x', type: 'castle' } });
        expect(res.status).toBe(400);
    });

    it('returns 400 when update has no heritageSiteId', async () => {
        const res = await submit({ action: 'update', villageId, data: site({ name: 'x' }) });
        expect(res.status).toBe(400);
    });

    it('returns 404 for a missing target site', async () => {
        const res = await submit({ action: 'delete', villageId, heritageSiteId: 99999 });
        expect(res.status).toBe(404);
    });

    it('lists only my requests', async () => {
        const res = await request(app).get('/api/v1/heritage-site-requests/mine').set(auth(userToken));

        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(1);
    });

    it('forbids a normal user from listing pending requests (403)', async () => {
        const res = await request(app).get('/api/v1/heritage-site-requests').set(auth(userToken));
        expect(res.status).toBe(403);
    });

    it('forbids a normal user from approving (403)', async () => {
        const res = await request(app)
            .patch('/api/v1/heritage-site-requests/1/approve')
            .set(auth(userToken))
            .send({});

        expect(res.status).toBe(403);
    });
});

describe('Heritage sites: review', () => {
    const pending = async () => {
        const res = await request(app).get('/api/v1/heritage-site-requests').set(auth(adminToken));
        return res.body.data;
    };

    it('approves a create request: applies it, logs it, removes it from pending', async () => {
        const [req1] = await pending();

        const res = await request(app)
            .patch(`/api/v1/heritage-site-requests/${req1.id}/approve`)
            .set(auth(adminToken))
            .send({ reviewNote: 'Verified' });

        expect(res.status).toBe(200);
        expect(await pending()).toHaveLength(0);

        const list = await request(app).get(`${sitesUrl()}?search=cave`);
        expect(list.body.data).toHaveLength(1);

        const history = db.select().from(heritageSiteRequestHistory).all();
        expect(history.some((h) => h.decision === 'approved' && h.reviewNote === 'Verified')).toBe(true);
    });

    it('returns 404 when reviewing the same request twice', async () => {
        const res = await request(app)
            .patch('/api/v1/heritage-site-requests/1/approve')
            .set(auth(adminToken))
            .send({});

        expect(res.status).toBe(404);
        expect(res.body.code).toBe('REQUEST_NOT_FOUND');
    });

    it('rejects a request: nothing is applied, but it is logged', async () => {
        const created = await submit({ action: 'create', villageId, data: site({ name: 'Rejected Place', type: 'other' }) });

        const res = await request(app)
            .patch(`/api/v1/heritage-site-requests/${created.body.data.id}/reject`)
            .set(auth(adminToken))
            .send({ reviewNote: 'Not enough evidence' });

        expect(res.status).toBe(200);

        const list = await request(app).get(`${sitesUrl()}?search=rejected`);
        expect(list.body.data).toHaveLength(0);

        const history = db.select().from(heritageSiteRequestHistory).all();
        expect(history.some((h) => h.decision === 'rejected')).toBe(true);
    });

    it('fails approval with 409 when the change would create a duplicate, and keeps the request', async () => {
        await submit({ action: 'create', villageId, data: site({ name: 'Old Mosque', type: 'religious_site' }) });
        const [dup] = await pending();

        const res = await request(app)
            .patch(`/api/v1/heritage-site-requests/${dup.id}/approve`)
            .set(auth(adminToken))
            .send({});

        expect(res.status).toBe(409);
        expect(await pending()).toHaveLength(1);
    });

    it('approves an update and a delete request', async () => {
        const list = await request(app).get(`${sitesUrl()}?search=viewpoint`);
        const target = list.body.data[0];

        const upd = await submit({
            action: 'update',
            villageId,
            heritageSiteId: target.id,
            data: { name: 'East Viewpoint', description: 'Great view', type: 'viewpoint' },
        });
        await request(app).patch(`/api/v1/heritage-site-requests/${upd.body.data.id}/approve`).set(auth(adminToken)).send({});

        const after = await request(app).get(`${sitesUrl()}/${target.id}`);
        expect(after.body.data.description).toBe('Great view');

        const del = await submit({ action: 'delete', villageId, heritageSiteId: target.id });
        await request(app).patch(`/api/v1/heritage-site-requests/${del.body.data.id}/approve`).set(auth(adminToken)).send({});

        const gone = await request(app).get(`${sitesUrl()}/${target.id}`);
        expect(gone.status).toBe(404);
    });
});

describe('Heritage sites: village deletion', () => {
    it('removes the sites with the village but keeps the history', async () => {
        const historyBefore = db.select().from(heritageSiteRequestHistory).all().length;

        const del = await request(app).delete(`/api/v1/villages/${villageId}`).set(auth(adminToken));
        expect(del.status).toBe(200);

        expect(db.select().from(heritageSites).all()).toHaveLength(0);
        expect(db.select().from(heritageSiteRequestHistory).all()).toHaveLength(historyBefore);
    });
});
