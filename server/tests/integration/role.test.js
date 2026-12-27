const express = require('express');
const request = require('supertest');
const { requireRole } = require('../../src/middlewares/role.middleware');

function testApp(account) {
    const app = express();
    app.use(express.json());
    app.use((req, res, next) => {
        req.user = account;
        next();
    });
    app.post('/admin', requireRole('admin'), (req, res) => res.sendStatus(204));
    app.get('/profile', requireRole('user', 'admin'), (req, res) => res.sendStatus(204));
    return app;
}

const user = { id: '1', role: 'user', isActive: true };
const admin = { id: '2', role: 'admin', isActive: true };

test('Peran dari klien tidak dapat menggantikan autentikasi', async () => {
    await request(testApp()).post('/admin?role=admin').set('X-Role', 'admin').send(admin)
        .expect(401, { success: false, message: 'Autentikasi diperlukan', errors: [] });
});

test.each([
    ['pengguna biasa', user],
    ['admin nonaktif', { ...admin, isActive: false }],
    ['admin tanpa status', { ...admin, isActive: undefined }],
    ['peran tidak dikenal', { ...user, role: 'root' }],
])('Menolak akses administrasi untuk %s', async (_, account) => {
    await request(testApp(account)).post('/admin').send(admin)
        .expect(403, { success: false, message: 'Akses ditolak', errors: [] });
});

test('Admin aktif dapat melewati pemeriksaan administrasi', async () => {
    await request(testApp(admin)).post('/admin').expect(204);
});

test.each([user, admin])('Profil mengizinkan peran $role yang aktif', async account => {
    await request(testApp(account)).get('/profile').expect(204);
});

test('Konfigurasi kosong atau salah ditolak saat route dibuat', () => {
    expect(() => requireRole()).toThrow(TypeError);
    expect(() => requireRole('user', 'root')).toThrow(TypeError);
});
