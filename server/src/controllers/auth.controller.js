const service = require('../services/auth.service');
const { authConfig } = require('../config/auth');
const { successResponse } = require('../utils/response');

function readCookie(req) {
    return /(?:^|;\s*)ft_refresh=([a-f0-9]{64})(?:;|$)/.exec(req.get('Cookie') || '')?.[1];
}

function sendSession(res, session) {
    const { cookie, refreshMs } = authConfig();
    res.cookie('ft_refresh', session.refresh, { ...cookie, maxAge: refreshMs });
    return successResponse(res, 200, 'Sesi aktif', session.data);
}

async function register(req, res) {
    const user = await service.register(req.body);
    return successResponse(res, 201, 'Akun berhasil dibuat', user);
}

async function login(req, res) {
    return sendSession(res, await service.login(req.body));
}

async function refresh(req, res) {
    return sendSession(res, await service.rotate(readCookie(req)));
}

async function logout(req, res) {
    await service.logout(readCookie(req));
    res.clearCookie('ft_refresh', authConfig().cookie);
    return successResponse(res, 200, 'Berhasil keluar');
}

function me(req, res) {
    return successResponse(res, 200, 'Profil pengguna', service.publicUser(req.user));
}

async function update(req, res) {
    await req.user.update({ name: req.body.name });
    return successResponse(res, 200, 'Profil diperbarui', service.publicUser(req.user));
}

module.exports = { register, login, refresh, logout, me, update };
