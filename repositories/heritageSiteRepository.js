const { eq, and, ne, like, asc, desc, count, sql } = require('drizzle-orm');
const { db } = require('../db');
const { heritageSites, heritageSiteRequestHistory } = require('../db/HistoryAndHeritage.schema');

const sortColumns = {
    name: heritageSites.name,
    type: heritageSites.type,
    createdAt: heritageSites.createdAt,
};

const listByVillage = (villageId, { page, limit, type, search, sortBy, order }) => {
    const conditions = [eq(heritageSites.villageId, villageId)];
    if (type) conditions.push(eq(heritageSites.type, type));
    if (search) conditions.push(like(heritageSites.name, `%${search}%`));
    const where = and(...conditions);

    const direction = order === 'desc' ? desc : asc;

    const items = db
        .select()
        .from(heritageSites)
        .where(where)
        .orderBy(direction(sortColumns[sortBy]), asc(heritageSites.id))
        .limit(limit)
        .offset((page - 1) * limit)
        .all();

    const { total } = db.select({ total: count() }).from(heritageSites).where(where).get();

    return { items, total };
};

const getById = (id) => {
    return db.select().from(heritageSites).where(eq(heritageSites.id, id)).get();
};

const findByVillageAndName = (villageId, name, ignoreId) => {
    const conditions = [
        eq(heritageSites.villageId, villageId),
        sql`lower(${heritageSites.name}) = lower(${name})`,
    ];
    if (ignoreId) conditions.push(ne(heritageSites.id, ignoreId));

    return db.select().from(heritageSites).where(and(...conditions)).get();
};

const logDirectChange = (tx, { action, villageId, heritageSiteId, requestedData, previousData, adminId }) => {
    const now = new Date();

    tx.insert(heritageSiteRequestHistory)
        .values({
            action,
            villageId,
            heritageSiteId,
            decision: 'approved',
            requestedData: requestedData ?? null,
            previousData: previousData ?? null,
            requestedBy: adminId,
            requestedAt: now,
            reviewedBy: adminId,
            reviewNote: 'Direct admin change',
            reviewedAt: now,
        })
        .run();
};

const createSite = (siteData, adminId) => {
    return db.transaction((tx) => {
        const site = tx.insert(heritageSites).values(siteData).returning().get();

        logDirectChange(tx, {
            action: 'create',
            villageId: site.villageId,
            heritageSiteId: site.id,
            requestedData: {
                name: site.name,
                description: site.description,
                type: site.type,
                source: site.source,
            },
            adminId,
        });

        return site;
    });
};

const updateSite = (id, siteData, adminId) => {
    return db.transaction((tx) => {
        const previous = tx.select().from(heritageSites).where(eq(heritageSites.id, id)).get();
        if (!previous) return undefined;

        const site = tx
            .update(heritageSites)
            .set({ ...siteData, updatedAt: new Date() })
            .where(eq(heritageSites.id, id))
            .returning()
            .get();

        logDirectChange(tx, {
            action: 'update',
            villageId: previous.villageId,
            heritageSiteId: id,
            requestedData: siteData,
            previousData: previous,
            adminId,
        });

        return site;
    });
};

const deleteSite = (id, adminId) => {
    return db.transaction((tx) => {
        const previous = tx.select().from(heritageSites).where(eq(heritageSites.id, id)).get();
        if (!previous) return undefined;

        tx.delete(heritageSites).where(eq(heritageSites.id, id)).run();

        logDirectChange(tx, {
            action: 'delete',
            villageId: previous.villageId,
            heritageSiteId: id,
            previousData: previous,
            adminId,
        });

        return previous;
    });
};

module.exports = {
    listByVillage,
    getById,
    findByVillageAndName,
    createSite,
    updateSite,
    deleteSite,
};