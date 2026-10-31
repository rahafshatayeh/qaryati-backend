const { eq, and, ne, like, gte, lte, asc, desc, count, sql } = require('drizzle-orm');
const { db } = require('../db');
const { historicalEvents, historicalEventRequestHistory } = require('../db/HistoryAndHeritage.schema');

const sortColumns = {
    eventYear: historicalEvents.eventYear,
    title: historicalEvents.title,
    createdAt: historicalEvents.createdAt,
};

const listByVillage = (villageId, { page, limit, fromYear, toYear, search, sortBy, order }) => {
    const conditions = [eq(historicalEvents.villageId, villageId)];
    if (fromYear) conditions.push(gte(historicalEvents.eventYear, fromYear));
    if (toYear) conditions.push(lte(historicalEvents.eventYear, toYear));
    if (search) conditions.push(like(historicalEvents.title, `%${search}%`));
    const where = and(...conditions);

    const direction = order === 'desc' ? desc : asc;

    const items = db
        .select()
        .from(historicalEvents)
        .where(where)
        .orderBy(direction(sortColumns[sortBy]), asc(historicalEvents.id))
        .limit(limit)
        .offset((page - 1) * limit)
        .all();

    const { total } = db.select({ total: count() }).from(historicalEvents).where(where).get();

    return { items, total };
};

const getById = (id) => {
    return db.select().from(historicalEvents).where(eq(historicalEvents.id, id)).get();
};

const findDuplicate = (villageId, title, eventYear, ignoreId) => {
    const conditions = [
        eq(historicalEvents.villageId, villageId),
        eq(historicalEvents.eventYear, eventYear),
        sql`lower(${historicalEvents.title}) = lower(${title})`,
    ];
    if (ignoreId) conditions.push(ne(historicalEvents.id, ignoreId));

    return db.select().from(historicalEvents).where(and(...conditions)).get();
};

const logDirectChange = (tx, { action, villageId, historicalEventId, requestedData, previousData, adminId }) => {
    const now = new Date();

    tx.insert(historicalEventRequestHistory)
        .values({
            action,
            villageId,
            historicalEventId,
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

const createEvent = (eventData, adminId) => {
    return db.transaction((tx) => {
        const event = tx.insert(historicalEvents).values(eventData).returning().get();

        logDirectChange(tx, {
            action: 'create',
            villageId: event.villageId,
            historicalEventId: event.id,
            requestedData: {
                title: event.title,
                description: event.description,
                eventYear: event.eventYear,
                source: event.source,
            },
            adminId,
        });

        return event;
    });
};

const updateEvent = (id, eventData, adminId) => {
    return db.transaction((tx) => {
        const previous = tx.select().from(historicalEvents).where(eq(historicalEvents.id, id)).get();
        if (!previous) return undefined;

        const event = tx
            .update(historicalEvents)
            .set({ ...eventData, updatedAt: new Date() })
            .where(eq(historicalEvents.id, id))
            .returning()
            .get();

        logDirectChange(tx, {
            action: 'update',
            villageId: previous.villageId,
            historicalEventId: id,
            requestedData: eventData,
            previousData: previous,
            adminId,
        });

        return event;
    });
};

const deleteEvent = (id, adminId) => {
    return db.transaction((tx) => {
        const previous = tx.select().from(historicalEvents).where(eq(historicalEvents.id, id)).get();
        if (!previous) return undefined;

        tx.delete(historicalEvents).where(eq(historicalEvents.id, id)).run();

        logDirectChange(tx, {
            action: 'delete',
            villageId: previous.villageId,
            historicalEventId: id,
            previousData: previous,
            adminId,
        });

        return previous;
    });
};

module.exports = {
    listByVillage,
    getById,
    findDuplicate,
    createEvent,
    updateEvent,
    deleteEvent,
};
