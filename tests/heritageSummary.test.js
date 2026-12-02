const request = require('supertest');
const app = require('../app');
const { createAdminToken } = require('./helpers');

let adminToken;
let villageId;
let emptyVillageId;

const auth = () => ({ Authorization: `Bearer ${adminToken}` });
const summaryUrl = (id) => `/api/v1/villages/${id}/heritage-summary`;
const post = (path, body) => request(app).post(`/api/v1/villages/${villageId}/${path}`).set(auth()).send(body);

beforeAll(async () => {
    adminToken = await createAdminToken();

    const village = await request(app)
        .post('/api/v1/villages')
        .set(auth())
        .send({ currentName: 'Summary Village', governorate: 'Nablus' });
    villageId = village.body.id;

    const empty = await request(app)
        .post('/api/v1/villages')
        .set(auth())
        .send({ currentName: 'Empty Summary Village', governorate: 'Nablus' });
    emptyVillageId = empty.body.id;

    await post('heritage-sites', { name: 'Old Mosque', type: 'religious_site' });
    await post('heritage-sites', { name: 'Old Church', type: 'religious_site' });
    await post('heritage-sites', { name: 'Main Spring', type: 'spring' });
    await post('events', { title: 'Village founded', eventYear: 1850 });
    await post('events', { title: 'School opened', eventYear: 1920 });
    await post('cultural-items', { name: 'Tatreez', category: 'craft' });
    await request(app)
        .put(`/api/v1/villages/${villageId}/history`)
        .set(auth())
        .send({ overview: 'A short overview.' });
});

describe('Heritage summary (raw SQL report)', () => {
    it('returns counts and groups for a village', async () => {
        const res = await request(app).get(summaryUrl(villageId));

        expect(res.status).toBe(200);
        expect(res.body.data).toEqual({
            villageId,
            heritageSites: 3,
            historicalEvents: 2,
            culturalItems: 1,
            earliestEventYear: 1850,
            latestEventYear: 1920,
            hasHistoryOverview: true,
            heritageSitesByType: [
                { type: 'religious_site', total: 2 },
                { type: 'spring', total: 1 },
            ],
            culturalItemsByCategory: [{ category: 'craft', total: 1 }],
        });
    });

    it('returns zeros and nulls for a village without heritage data', async () => {
        const res = await request(app).get(summaryUrl(emptyVillageId));

        expect(res.status).toBe(200);
        expect(res.body.data).toEqual({
            villageId: emptyVillageId,
            heritageSites: 0,
            historicalEvents: 0,
            culturalItems: 0,
            earliestEventYear: null,
            latestEventYear: null,
            hasHistoryOverview: false,
            heritageSitesByType: [],
            culturalItemsByCategory: [],
        });
    });

    it('is public (no token needed)', async () => {
        const res = await request(app).get(summaryUrl(villageId));
        expect(res.status).toBe(200);
    });

    it('returns 404 for a missing village', async () => {
        const res = await request(app).get(summaryUrl(99999));

        expect(res.status).toBe(404);
        expect(res.body.code).toBe('VILLAGE_NOT_FOUND');
    });

    it('returns 400 for an invalid village id', async () => {
        const res = await request(app).get(summaryUrl('abc'));
        expect(res.status).toBe(400);
    });
});
