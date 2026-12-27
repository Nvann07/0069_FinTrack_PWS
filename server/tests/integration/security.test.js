const { randomBytes, randomUUID } = require('node:crypto');
const jwt = require('jsonwebtoken');
const request = require('supertest');

process.env.JWT_SECRET = randomBytes(32).toString('hex');
const app = require('../../src/app');
const { authConfig } = require('../../src/config/auth');
const { origins } = require('../../src/config/env');
const { repository } = require('../../src/repositories/auth.repository');

jest.mock('../../src/repositories/auth.repository');

const claims = { issuer: 'fintrack-api', audience: 'fintrack', subject: randomUUID(), expiresIn: 900 };
const { secret } = authConfig();
const sid = randomUUID();
const bearer = token => request(app).get('/api/v1/auth/me').set('Authorization', 'Bearer ' + token);

test.each([
    ['kedaluwarsa', { expiresIn: -60 }],
    ['penerbit salah', { issuer: 'lain' }],
    ['audiens salah', { audience: 'lain' }],
    ['belum berlaku', { notBefore: 120 }],
    ['algoritma berbeda', { algorithm: 'HS384' }],
])('Tolak JWT dengan klaim %s sebelum mengakses data sesi', async (_, options) => {
    const token = jwt.sign({ sid }, secret, { ...claims, ...options });
    await bearer(token).expect(401);
    expect(repository).not.toHaveBeenCalled();
});

test('Token dari kunci berbeda dan sesi tanpa ID ditolak', async () => {
    await bearer(jwt.sign({ sid }, randomBytes(32), claims)).expect(401);
    await bearer(jwt.sign({}, secret, claims)).expect(401);
    expect(repository).not.toHaveBeenCalled();
});

test('JWT yang sah tidak menghidupkan kembali sesi yang dicabut', async () => {
    const sessionUser = jest.fn().mockResolvedValue(null);
    repository.mockReturnValueOnce({ sessionUser });
    await bearer(jwt.sign({ sid }, secret, claims)).expect(401);
    expect(sessionUser).toHaveBeenCalledWith(claims.subject, sid);
});

test.each(['register', 'login', 'refresh', 'logout'])('POST %s memerlukan perlindungan CSRF', async action => {
    const path = '/api/v1/auth/' + action;
    await request(app).post(path).set('Origin', origins[0]).expect(403);
    const res = await request(app).post(path).set('Origin', 'https://asing.invalid')
        .set('X-FinTrack-CSRF', '1').expect(403);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
    expect(res.headers['set-cookie']).toBeUndefined();
});

test('Header keamanan aktif dan server tidak mempublikasikan identitas Express', async () => {
    const res = await request(app).get('/api/v1/health').expect(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['content-security-policy']).toContain("default-src 'self'");
});

test('Body lebih dari 100 KiB ditolak sebelum autentikasi', async () => {
    const result = await request(app).post('/api/v1/auth/register')
        .send({ name: 'a'.repeat(102400) }).expect(413);
    expect(result.body.success).toBe(false);
    expect(result.text.length).toBeLessThan(512);
});

test('Galat internal tidak membocorkan detail koneksi atau token', async () => {
    const marker = randomBytes(16).toString('hex');
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
        repository.mockReturnValueOnce({ sessionUser: jest.fn().mockRejectedValue(new Error(marker)) });
        const token = jwt.sign({ sid }, secret, claims);
        const res = await bearer(token).expect(500);
        for (const value of [marker, token]) {
            expect(res.text).not.toContain(value);
            expect(JSON.stringify(spy.mock.calls)).not.toContain(value);
        }
    } finally {
        spy.mockRestore();
    }
});
