const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { createHash, randomBytes } = require('node:crypto');
const { UniqueConstraintError } = require('sequelize');
const { repository } = require('../repositories/auth.repository');
const { authConfig } = require('../config/auth');

const digest = token => createHash('sha256').update(token).digest('hex');
const invalid = () => Object.assign(new Error('Sesi tidak valid atau kedaluwarsa'), { status: 401 });
const publicUser = ({ id, name, email, role, isActive }) => ({ id, name, email, role, isActive });
const claims = { issuer: 'fintrack-api', audience: 'fintrack' };
let fallbackHash;

async function register({ name, email, password }) {
    try {
        const passwordHash = await bcrypt.hash(password, 12);
        return publicUser(await repository().createUser({ name, email, passwordHash, role: 'user' }));
    } catch (error) {
        if (error instanceof UniqueConstraintError) {
            throw Object.assign(new Error('Email sudah terdaftar'), { status: 409 });
        }
        throw error;
    }
}

async function issue(user, transaction) {
    const config = authConfig();
    const refresh = randomBytes(32).toString('hex');
    const session = await repository().createSession({
        userId: user.id, tokenHash: digest(refresh), expiresAt: new Date(Date.now() + config.refreshMs),
    }, transaction);
    const accessToken = jwt.sign({ sid: session.id }, config.secret, {
        ...claims, algorithm: 'HS256', subject: user.id, expiresIn: config.accessSeconds,
    });
    return { refresh, data: { user: publicUser(user), accessToken, expiresIn: config.accessSeconds } };
}

async function login({ email, password }) {
    const user = await repository().loginUser(email);
    fallbackHash ??= bcrypt.hash(randomBytes(32).toString('hex'), 12);
    const match = await bcrypt.compare(password, user?.passwordHash || await fallbackHash);
    if (!match || !user?.isActive) {
        throw Object.assign(new Error('Email atau kata sandi tidak sesuai, atau akun tidak aktif'), { status: 401 });
    }
    const repo = repository();
    return repo.db.transaction(async transaction => {
        const current = await repo.lockUser(user.id, transaction);
        if (!current?.isActive) throw invalid();
        return issue(current, transaction);
    });
}

async function rotate(token) {
    if (!token) throw invalid();
    const repo = repository();
    return repo.db.transaction(async transaction => {
        // Kunci akun sebelum sesi seperti pada penonaktifan untuk menghindari deadlock.
        const hash = digest(token);
        const owner = await repo.sessionOwner(hash);
        if (!owner) throw invalid();
        const user = await repo.lockUser(owner.userId, transaction);
        if (!user?.isActive) throw invalid();
        const session = await repo.lockSession(hash, transaction);
        if (!session || session.userId !== user.id) throw invalid();
        await session.update({ revokedAt: new Date() }, { transaction });
        return issue(user, transaction);
    });
}

async function authenticate(token) {
    const config = authConfig();
    let payload;
    try {
        payload = jwt.verify(token, config.secret, { ...claims, algorithms: ['HS256'] });
    } catch {
        throw invalid();
    }
    if (!payload.sub || !payload.sid || !payload.exp) throw invalid();
    const user = await repository().sessionUser(payload.sub, payload.sid);
    if (!user) throw invalid();
    return user;
}

async function logout(token) {
    if (token) await repository().revoke(digest(token));
}

module.exports = { register, login, rotate, authenticate, logout, publicUser };
