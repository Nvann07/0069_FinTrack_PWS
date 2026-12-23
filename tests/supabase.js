// Jalankan eksplisit melalui npm run test:supabase pada proyek pengembangan.
const assert = require('node:assert/strict');
const { randomUUID, randomBytes } = require('node:crypto');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const { authConfig } = require('../src/config/auth');
const { repository } = require('../src/repositories/auth.repository');

const email = 'fintrack-' + randomUUID() + '@example.org';
const credentials = { email, password: randomBytes(18).toString('hex') };
const post = name => request(app).post('/api/v1/auth/' + name).set('X-FinTrack-CSRF', '1');
const me = (session, method = 'get') => request(app)[method]('/api/v1/auth/me')
    .set('Authorization', 'Bearer ' + session.body.data.accessToken);
const cookie = response => response.headers['set-cookie'][0].split(';')[0];

async function run() {
    if (process.env.NODE_ENV !== 'development' ||
        !new URL(process.env.DATABASE_URL).hostname.endsWith('.pooler.supabase.com')) {
        throw new Error('Pengujian memerlukan Supabase pengembangan');
    }
    authConfig();
    const { db } = repository();
    const { User, RefreshToken } = db.models;
    let stage = 'koneksi';
    try {
        await db.authenticate();
        stage = 'registrasi';
        const account = { ...credentials, name: 'Penguji FinTrack' };
        const result = await post('register').send(account).expect(201);
        assert.equal(result.body.data.role, 'user');
        assert.ok(!result.body.data.passwordHash);
        await post('register').send(account).expect(409);
        const user = await User.findOne({ where: { email } });
        assert.equal(user.id, result.body.data.id);
        console.log('Lulus registrasi dan konflik email');

        stage = 'login';
        await post('login').send({ email, password: randomUUID() }).expect(401);
        const session = await post('login').send(credentials).expect(200);
        assert.match(session.headers['set-cookie'][0], /HttpOnly/);
        assert.match(session.headers['set-cookie'][0], /Max-Age=604800/);
        const decoded = jwt.verify(session.body.data.accessToken, authConfig().secret);
        assert.equal(decoded.exp - decoded.iat, 900);
        const stored = await RefreshToken.unscoped().findByPk(decoded.sid);
        assert.ok(stored.tokenHash !== cookie(session).split('=')[1]);
        console.log('Lulus login, JWT dan cookie sesi');

        stage = 'profil';
        await me(session).expect(200);
        await me(session, 'patch').send({ role: 'admin' }).expect(400);
        await me(session, 'patch').send({ name: 'Nama Baru' }).expect(200);
        assert.equal((await me(session)).body.data.name, 'Nama Baru');
        console.log('Lulus baca profil dan pembatasan perubahan');

        stage = 'dompet';
        await require('./supabase-wallets').exerciseWallets(db, user, session);

        stage = 'rotasi';
        const pair = await Promise.all([1, 2].map(() => post('refresh').set('Cookie', cookie(session))));
        assert.deepEqual(pair.map(r => r.status).sort(), [200, 401]);
        const renewed = pair.find(r => r.status === 200);
        assert.ok(cookie(renewed) !== cookie(session));
        await me(session).expect(401);
        await me(renewed).expect(200);
        await post('refresh').set('Cookie', cookie(session)).expect(401);
        console.log('Lulus rotasi bersamaan dan penolakan sesi lama');

        stage = 'penonaktifan akun';
        await user.update({ isActive: false });
        await me(renewed).expect(403);
        await post('login').send(credentials).expect(401);
        await post('refresh').set('Cookie', cookie(renewed)).expect(401);
        await user.update({ isActive: true });
        console.log('Lulus penolakan akun nonaktif');

        stage = 'logout';
        const logout = await post('logout').set('Cookie', cookie(renewed)).expect(200);
        assert.match(logout.headers['set-cookie'][0], /Expires=Thu, 01 Jan 1970/);
        await me(renewed).expect(401);
        await post('refresh').set('Cookie', cookie(renewed)).expect(401);
        console.log('Lulus logout dan pencabutan sesi');
    } catch (error) {
        console.error('Tahap gagal', stage, error.name, error.parent?.code || '');
        process.exitCode = 1;
    } finally {
        try {
            await User.destroy({ where: { email } });
            assert.equal(await User.count({ where: { email } }), 0);
            console.log('Akun uji telah dibersihkan');
        } finally {
            await db.close();
        }
    }
}

run().catch(error => {
    console.error('Verifikasi konfigurasi atau pembersihan gagal', error.name);
    process.exitCode = 1;
});
