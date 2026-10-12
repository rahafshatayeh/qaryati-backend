
const bcrypt = require('bcryptjs');
const userRepository = require('../repositories/userRepository');

const registerUser = async ({ username, email, password }) => {
    const existingEmail = userRepository.findUserByEmail(email);

    if (existingEmail) {
        const error = new Error('Email is already registered');
        error.statusCode = 409;
        throw error;
    }

    const existingUsername = userRepository.findUserByUsername(username);

    if (existingUsername) {
        const error = new Error('Username is already taken');
        error.statusCode = 409;
        throw error;
    }

    const passwordHash = await bcrypt.hash(password, 10);

    return userRepository.createUser({
        username,
        email,
        passwordHash,
        role: 'User',
    });
};

const loginUser = async ({ emailOrUsername, password }) => {
    const user = userRepository.findUserByEmailOrUsername(emailOrUsername);

    if (!user) {
        const error = new Error('Invalid email/username or password');
        error.statusCode = 401;
        throw error;
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
        const error = new Error('Invalid email/username or password');
        error.statusCode = 401;
        throw error;
    }

    return user;
};

module.exports = {
    registerUser,
    loginUser,
};
