const bcrypt = require('bcryptjs');
const userRepository = require('../repositories/userRepository');
const { Errors } = require('../utils/AppError');
const { bcryptRounds } = require('../config');

const promoteUserToAdmin = (userId) => {
    const existingUser = userRepository.findUserById(userId);

    if (!existingUser) {
        throw Errors.userNotFound();
    }

    if (existingUser.role === 'Admin') {
        throw Errors.userAlreadyAdmin();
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
        throw Errors.emailExists();
    }

    const existingUsername = userRepository.findUserByUsername(username);

    if (existingUsername) {
        throw Errors.usernameTaken();
    }

    const passwordHash = await bcrypt.hash(password, bcryptRounds);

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