const bcrypt = require('bcryptjs');
const userRepository = require('../repositories/userRepository');

const promoteUserToAdmin = (userId) => {
    const existingUser = userRepository.findUserById(userId);

    if (!existingUser) {
        const error = new Error('User not found');
        error.statusCode = 404;
        throw error;
    }

    if (existingUser.role === 'Admin') {
        const error = new Error('User is already an Admin');
        error.statusCode = 409;
        throw error;
    }

    const user = userRepository.updateUserRole(userId, 'Admin');

    return {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
    };
};

const createAdmin = async ({ username, email, password }) => {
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

    const admin = userRepository.createUser({
        username,
        email,
        passwordHash,
        role: 'Admin',
    });

    return {
        id: admin.id,
        username: admin.username,
        email: admin.email,
        role: admin.role,
    };
};

module.exports = {
    promoteUserToAdmin,
    createAdmin,
};