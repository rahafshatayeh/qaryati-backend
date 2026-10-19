require('dotenv').config();

const bcrypt = require('bcryptjs');
const { bcryptRounds } = require('../config');
const userRepository = require('../repositories/userRepository');
const { registerSchema } = require('../utils/authValidation');

const seedAdmin = async () => {
    const result = registerSchema.safeParse({
        username: process.env.ADMIN_USERNAME,
        email: process.env.ADMIN_EMAIL,
        password: process.env.ADMIN_PASSWORD,
    });

    if (!result.success) {
        console.error('Invalid ADMIN values in .env:');
        result.error.issues.forEach((i) => console.error(`- ${i.path.join('.')}: ${i.message}`));
        process.exit(1);
    }

    const { username, email, password } = result.data;

    const existing =
        userRepository.findUserByEmail(email) || userRepository.findUserByUsername(username);

    if (existing) {
        if (existing.role !== 'Admin') {
            userRepository.updateUserRole(existing.id, 'Admin');
            console.log(`User "${existing.username}" already existed, promoted to Admin.`);
        } else {
            console.log(`Admin "${existing.username}" already exists, nothing to do.`);
        }
        return;
    }

    const passwordHash = await bcrypt.hash(password, bcryptRounds);

    userRepository.createUser({ username, email, passwordHash, role: 'Admin' });

    console.log(`Admin "${username}" created.`);
};

seedAdmin().catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
});