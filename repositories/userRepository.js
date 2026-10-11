
const { eq, or } = require('drizzle-orm');
const { db } = require('../db');
const { users } = require('../db/schema');

const findUserByEmail = (email) => {
    return db.select().from(users).where(eq(users.email, email)).get();
};

const findUserByUsername = (username) => {
    return db
        .select()
        .from(users)
        .where(eq(users.username, username))
        .get();
};

const findUserByEmailOrUsername = (value) => {
    return db
        .select()
        .from(users)
        .where(
            or(eq(users.email, value), eq(users.username, value))
        )
        .get();
};

const createUser = (userData) => {
    return db.insert(users).values(userData).returning().get();
};


const updateUserRole = (userId, role) => {
    return db
        .update(users)
        .set({ role, updatedAt: new Date() })
        .where(eq(users.id, userId))
        .returning()
        .get();
};



const findUserById = (userId) => {
    return db
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .get();
};


const updateUserPassword = (userId, passwordHash) => {
    return db
        .update(users)
        .set({
            passwordHash,
            updatedAt: new Date(),
        })
        .where(eq(users.id, userId))
        .returning()
        .get();
};



module.exports = {
    findUserByEmail,
    findUserByUsername,
    findUserByEmailOrUsername,
    createUser,
    updateUserRole,
    findUserById,
    updateUserPassword,
};
