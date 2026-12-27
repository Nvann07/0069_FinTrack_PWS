const request = require('supertest');
const { randomBytes } = require('node:crypto');
process.env.JWT_SECRET = randomBytes(32).toString('hex');
const app = require('../../src/app');
const { origins } = require('../../src/config/env');
const post = path => request(app).post('/api/v1/auth/' + path).set('X-FinTrack-CSRF', '1');

test('Menolak registrasi dengan role atau password lebih dari 72 byte', async () => {
    const user = { email: 'user@example.org', name: 'Penguji', password: randomBytes(12).toString('hex') };
    await post('register').send({ ...user, role: 'admin' }).expect(400);
    await post('register').send({ ...user, password: 'é'.repeat(37) }).expect(400);
});

test('Preflight mendukung cookie hanya dari origin yang diizinkan', async () => {
    await request(app).options('/api/v1/auth/refresh').set('Origin', origins[0])
        .set('Access-Control-Request-Headers', 'X-FinTrack-CSRF')
        .expect('Access-Control-Allow-Origin', origins[0])
        .expect('Access-Control-Allow-Credentials', 'true').expect(204);
    await post('refresh').set('Origin', 'https://asing.invalid').expect(403);
    await request(app).post('/api/v1/auth/logout').expect(403);
});

test('Menolak akses tanpa sesi yang valid', async () => {
    await post('refresh').expect(401);
    await request(app).get('/api/v1/auth/me').expect(401);
    await request(app).get('/api/v1/auth/me').set('Authorization', 'Bearer invalid').expect(401);
});

test('Membatasi permintaan login yang gagal', async () => {
    for (let i = 0; i < 10; i++) await post('login').send({}).expect(400);
    await post('login').send({}).expect(429);
});

test('Respons galat JSON tidak memantulkan isi permintaan', async () => {
    const res = await post('register').type('json').send('{"password":"isi-rahasia"').expect(400);
    expect(res.text).not.toContain('isi-rahasia');
});
