const request = require('supertest');
const app = require('../app');
const bcrypt = require('bcryptjs');
const userRepository = require('../repositories/userRepository');

const createAdminToken = async () => {
    const passwordHash = await bcrypt.hash('admin12345', 4);

    userRepository.createUser({
        username: 'admin',
        email: 'admin@test.com',
        passwordHash,
        role: 'Admin',
    });

    const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ emailOrUsername: 'admin', password: 'admin12345' });

    return res.body.token;
};

const createUserToken = async () => {
    await request(app)
        .post('/api/v1/auth/register')
        .send({ username: 'normal', email: 'normal@test.com', password: '12345678' });

    const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ emailOrUsername: 'normal', password: '12345678' });

    return res.body.token;
};

module.exports = { createAdminToken, createUserToken };