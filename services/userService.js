const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const userRepository = require('../repositories/userRepository');
const { Errors } = require('../utils/AppError');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

const registerUser = async ({ username, email, password }) => {
    const existingEmail = userRepository.findUserByEmail(email);

    if (existingEmail) {
        throw Errors.emailExists();
    }

    const existingUsername = userRepository.findUserByUsername(username);

    if (existingUsername) {
        throw Errors.usernameTaken();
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
        throw Errors.invalidCredentials();
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
        throw Errors.invalidCredentials();
    }
const token = jwt.sign(
        { userId: user.id, role: user.role }, 
        JWT_SECRET, 
        { expiresIn: '24h' }
    );

    
    return { user, token };
};



const changeUserPassword = async ({ userId, currentPassword, newPassword }) => {
    const user = userRepository.findUserById(userId);

    if (!user) {
        throw Errors.userNotFound();
    }

    const isCurrentPasswordValid = await bcrypt.compare(
        currentPassword,
        user.passwordHash
    );

    if (!isCurrentPasswordValid) {
        throw Errors.currentPasswordIncorrect();
    }

    if (currentPassword === newPassword) {
        throw Errors.samePassword();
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