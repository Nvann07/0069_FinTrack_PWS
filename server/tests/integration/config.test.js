const request = require('supertest');
const app = require('../../src/app');
const { readConfig, origins } = require('../../src/config/env');

test.each([{ PORT: 'abc' }, { PORT: 0 }, { NODE_ENV: 'production' },
    { CORS_ORIGINS: '*' }, { NODE_ENV: 'production', CORS_ORIGINS: 'http://example.org' }])(
    'Menolak konfigurasi tidak valid %j', env => expect(() => readConfig(env)).toThrow()
);

test('CORS hanya mengizinkan origin terdaftar', async () => {
    await request(app).get('/api/v1/health').set('Origin', origins[0])
        .expect('Access-Control-Allow-Origin', origins[0]);
    const res = await request(app).get('/api/v1/health').set('Origin', 'https://asing.invalid');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
});
