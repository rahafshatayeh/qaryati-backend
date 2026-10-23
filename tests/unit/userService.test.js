jest.mock('../../repositories/userRepository');

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userRepository = require('../../repositories/userRepository');
const userService = require('../../services/userService');

beforeEach(() => {
    jest.resetAllMocks();
});

describe('userService.registerUser', () => {
    const input = { username: 'tester', email: 'tester@test.com', password: '12345678' };

    it('throws when the email already exists', async () => {
        userRepository.findUserByEmail.mockReturnValue({ id: 1 });

        await expect(userService.registerUser(input)).rejects.toMatchObject({
            statusCode: expect.any(Number),
        });
        expect(userRepository.createUser).not.toHaveBeenCalled();
    });

    it('throws when the username is taken', async () => {
        userRepository.findUserByEmail.mockReturnValue(undefined);
        userRepository.findUserByUsername.mockReturnValue({ id: 1 });

        await expect(userService.registerUser(input)).rejects.toBeDefined();
        expect(userRepository.createUser).not.toHaveBeenCalled();
    });

    it('hashes the password and creates a User', async () => {
        userRepository.findUserByEmail.mockReturnValue(undefined);
        userRepository.findUserByUsername.mockReturnValue(undefined);
        userRepository.createUser.mockImplementation((data) => ({ id: 1, ...data }));

        await userService.registerUser(input);

        const saved = userRepository.createUser.mock.calls[0][0];
        expect(saved.role).toBe('User');
        expect(saved.passwordHash).not.toBe(input.password);
        expect(await bcrypt.compare(input.password, saved.passwordHash)).toBe(true);
    });
});

describe('userService.loginUser', () => {
    it('throws for an unknown user', async () => {
        userRepository.findUserByEmailOrUsername.mockReturnValue(undefined);

        await expect(
            userService.loginUser({ emailOrUsername: 'nobody', password: 'x' })
        ).rejects.toBeDefined();
    });

    it('throws for a wrong password', async () => {
        const passwordHash = await bcrypt.hash('right-password', 4);
        userRepository.findUserByEmailOrUsername.mockReturnValue({ id: 1, role: 'User', passwordHash });

        await expect(
            userService.loginUser({ emailOrUsername: 'tester', password: 'wrong' })
        ).rejects.toBeDefined();
    });

    it('returns a token containing userId and role', async () => {
        const passwordHash = await bcrypt.hash('right-password', 4);
        userRepository.findUserByEmailOrUsername.mockReturnValue({ id: 7, role: 'Admin', passwordHash });

        const { token } = await userService.loginUser({
            emailOrUsername: 'tester',
            password: 'right-password',
        });

        const payload = jwt.verify(token, process.env.JWT_SECRET);
        expect(payload.userId).toBe(7);
        expect(payload.role).toBe('Admin');
    });
});

describe('userService.changeUserPassword', () => {
    it('throws when the current password is wrong', async () => {
        const passwordHash = await bcrypt.hash('current-pass', 4);
        userRepository.findUserById.mockReturnValue({ id: 1, passwordHash });

        await expect(
            userService.changeUserPassword({ userId: 1, currentPassword: 'wrong', newPassword: 'newpass123' })
        ).rejects.toBeDefined();
        expect(userRepository.updateUserPassword).not.toHaveBeenCalled();
    });

    it('throws when the new password equals the current one', async () => {
        const passwordHash = await bcrypt.hash('current-pass', 4);
        userRepository.findUserById.mockReturnValue({ id: 1, passwordHash });

        await expect(
            userService.changeUserPassword({
                userId: 1,
                currentPassword: 'current-pass',
                newPassword: 'current-pass',
            })
        ).rejects.toBeDefined();
    });

    it('saves a new hash on success', async () => {
        const passwordHash = await bcrypt.hash('current-pass', 4);
        userRepository.findUserById.mockReturnValue({ id: 1, passwordHash });

        const result = await userService.changeUserPassword({
            userId: 1,
            currentPassword: 'current-pass',
            newPassword: 'newpass123',
        });

        expect(result.message).toBe('Password changed successfully');
        const [id, newHash] = userRepository.updateUserPassword.mock.calls[0];
        expect(id).toBe(1);
        expect(await bcrypt.compare('newpass123', newHash)).toBe(true);
    });
});