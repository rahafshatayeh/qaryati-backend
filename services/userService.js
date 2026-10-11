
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



const changeUserPassword = async ({ userId, currentPassword, newPassword }) => {
    const user = userRepository.findUserById(userId);

    if (!user) {
        const error = new Error('User not found');
        error.statusCode = 404;
        throw error;
    }

    const isCurrentPasswordValid = await bcrypt.compare(
        currentPassword,
        user.passwordHash
    );

    if (!isCurrentPasswordValid) {
        const error = new Error('Current password is incorrect');
        error.statusCode = 400;
        throw error;
    }

    if (currentPassword === newPassword) {
        const error = new Error(
            'New password must be different from current password'
        );
        error.statusCode = 400;
        throw error;
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    userRepository.updateUserPassword(userId, newPasswordHash);

    return { message: 'Password changed successfully' };
};


module.exports = {
    registerUser,
    loginUser,
    changeUserPassword,
};
