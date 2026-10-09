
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

module.exports = {
    findUserByEmail,
    findUserByUsername,
    findUserByEmailOrUsername,
    createUser,
};
