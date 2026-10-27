const { eq, and, ne, like, asc, desc, count, sql } = require('drizzle-orm');
const { db } = require('../db');
const { culturalItems, culturalItemRequestHistory } = require('../db/HistoryAndHeritage.schema');

const sortColumns = {
    name: culturalItems.name,
    category: culturalItems.category,
    createdAt: culturalItems.createdAt,
};

const listByVillage = (villageId, { page, limit, category, search, sortBy, order }) => {
    const conditions = [eq(culturalItems.villageId, villageId)];
    if (category) conditions.push(eq(culturalItems.category, category));
    if (search) conditions.push(like(culturalItems.name, `%${search}%`));
    const where = and(...conditions);

    const direction = order === 'desc' ? desc : asc;

    const items = db
        .select()
        .from(culturalItems)
        .where(where)
        .orderBy(direction(sortColumns[sortBy]), asc(culturalItems.id))
        .limit(limit)
        .offset((page - 1) * limit)
        .all();

    const { total } = db.select({ total: count() }).from(culturalItems).where(where).get();

    return { items, total };
};

const getById = (id) => {
    return db.select().from(culturalItems).where(eq(culturalItems.id, id)).get();
};

// Used to reject duplicates (same name and category in the same village)
const findDuplicate = (villageId, name, category, ignoreId) => {
    const conditions = [
        eq(culturalItems.villageId, villageId),
        eq(culturalItems.category, category),
        sql`lower(${culturalItems.name}) = lower(${name})`,
    ];
    if (ignoreId) conditions.push(ne(culturalItems.id, ignoreId));

    return db.select().from(culturalItems).where(and(...conditions)).get();
};

const logDirectChange = (tx, { action, villageId, culturalItemId, requestedData, previousData, adminId }) => {
    const now = new Date();

    tx.insert(culturalItemRequestHistory)
        .values({
            action,
            villageId,
            culturalItemId,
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

const createItem = (itemData, adminId) => {
    return db.transaction((tx) => {
        const item = tx.insert(culturalItems).values(itemData).returning().get();

        logDirectChange(tx, {
            action: 'create',
            villageId: item.villageId,
            culturalItemId: item.id,
            requestedData: {
                name: item.name,
                description: item.description,
                category: item.category,
                source: item.source,
            },
            adminId,
        });

        return item;
    });
};

const updateItem = (id, itemData, adminId) => {
    return db.transaction((tx) => {
        const previous = tx.select().from(culturalItems).where(eq(culturalItems.id, id)).get();
        if (!previous) return undefined;

        const item = tx
            .update(culturalItems)
            .set({ ...itemData, updatedAt: new Date() })
            .where(eq(culturalItems.id, id))
            .returning()
            .get();

        logDirectChange(tx, {
            action: 'update',
            villageId: previous.villageId,
            culturalItemId: id,
            requestedData: itemData,
            previousData: previous,
            adminId,
        });

        return item;
    });
};

const deleteItem = (id, adminId) => {
    return db.transaction((tx) => {
        const previous = tx.select().from(culturalItems).where(eq(culturalItems.id, id)).get();
        if (!previous) return undefined;

        tx.delete(culturalItems).where(eq(culturalItems.id, id)).run();

        logDirectChange(tx, {
            action: 'delete',
            villageId: previous.villageId,
            culturalItemId: id,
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
    createItem,
    updateItem,
    deleteItem,
};
