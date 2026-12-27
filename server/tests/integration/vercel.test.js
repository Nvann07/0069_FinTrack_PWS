const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const request = require('supertest');
const { randomBytes } = require('node:crypto');
const { build } = require('../../deployment/vercel/build');

const original = process.env;
let app;
let store;
beforeAll(() => {
    process.env = {
        ...original, NODE_ENV: 'production', VERCEL: '1', VERCEL_ENV: 'production',
        VERCEL_URL: 'backend.example.org', CORS_ORIGINS: 'https://ui.example.org',
        DATABASE_URL: 'postgresql://tester:' + randomBytes(16).toString('hex') + '@test.pooler.supabase.com:6543/postgres',
        JWT_SECRET: randomBytes(32).toString('hex'), DB_CA_CERT: '', COOKIE_SAME_SITE: 'lax',
    };
    jest.isolateModules(() => {
        store = require('../../src/repositories/rate-limit.store').PostgresStore;
        app = require('../../src/app');
    });
});
afterAll(() => { process.env = original; });

test('Entry Express memuat health check dan melindungi data di Vercel', async () => {
    expect(app.get('trust proxy')).toBe(1);
    const res = await request(app).get('/api/v1/health').expect(200);
    expect(res.body.data.environment).toBe('production');
    await request(app).get('/api/v1/wallets').expect(401);
    await request(app).get('/api/v1/unknown').expect(404);
});

test('Semua referensi aset Swagger berasal dari hasil build atau route inisialisasi', async () => {
    const output = fs.mkdtempSync(path.join(os.tmpdir(), 'fintrack-static-'));
    try {
        const assets = build(output);
        const page = await request(app).get('/api-docs/').expect(200);
        const urls = [...page.text.matchAll(/(?:href|src)="([^"]+)"/g)].map(match => match[1]);
        expect(urls.sort()).toEqual([...assets.map(asset => '/swagger-assets/' + asset), '/api-docs/swagger-ui-init.js'].sort());
        for (const asset of assets) {
            const size = fs.statSync(path.join(output, asset)).size;
            expect(size).toBeGreaterThan(0);
            await request(app).get('/swagger-assets/' + asset).expect(200).expect('Content-Length', String(size));
        }
        await request(app).get('/swagger-assets/package.json').expect(404);
        await request(app).get('/api-docs').expect(200);
        await request(app).get('/api-docs/swagger-ui-init.js').expect(200).expect(/api-docs.json/);
        const doc = await request(app).get('/api-docs.json').expect(200);
        expect(doc.body.servers).toEqual([{ url: '/api/v1' }]);
        expect(doc.text).not.toContain(process.env.JWT_SECRET);
        expect(doc.text).not.toContain(process.env.DATABASE_URL);
    } finally {
        fs.rmSync(output, { recursive: true, force: true });
    }
});

test('Origin frontend dan Swagger produksi diizinkan, origin asing ditolak', async () => {
    for (const origin of ['https://ui.example.org', 'https://backend.example.org']) {
        await request(app).options('/api/v1/auth/login').set('Origin', origin)
            .expect('Access-Control-Allow-Origin', origin).expect('Access-Control-Allow-Credentials', 'true').expect(204);
    }
    await request(app).post('/api/v1/auth/logout').set('Origin', 'https://asing.invalid')
        .set('X-FinTrack-CSRF', '1').expect(403);
});

test('Batas produksi membaca IP dari satu proxy dan menolak percobaan ke-11', async () => {
    const hit = jest.spyOn(store.prototype, 'increment').mockResolvedValue({
        totalHits: 11, resetTime: new Date(Date.now() + 60000),
    });
    try {
        await request(app).post('/api/v1/auth/login')
            .set('Origin', 'https://backend.example.org').set('X-FinTrack-CSRF', '1')
            .set('X-Forwarded-For', '192.0.2.99, 192.0.2.7').send({}).expect(429);
        expect(hit).toHaveBeenCalledWith('192.0.2.7');
    } finally {
        hit.mockRestore();
    }
});
