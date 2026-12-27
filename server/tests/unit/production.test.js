const { randomBytes } = require('node:crypto');
const { rootCertificates } = require('node:tls');
const { readConfig } = require('../../src/config/env');
const { checkProduction } = require('../../src/config/production');
const { databaseConfig } = require('../../src/config/database');
const { authConfig } = require('../../src/config/auth');

const env = {
    VERCEL: '1', VERCEL_ENV: 'production', NODE_ENV: 'production',
    VERCEL_URL: 'fintrack-123.example.org', VERCEL_PROJECT_PRODUCTION_URL: 'fintrack.example.org',
    DATABASE_URL: 'postgresql://tester:' + randomBytes(16).toString('hex') + '@test.pooler.supabase.com:6543/postgres',
    DB_CA_CERT: rootCertificates[0].replace(/\n/g, '\\n'), JWT_SECRET: randomBytes(32).toString('hex'),
};

test('Vercel mempercayai URL aplikasi sendiri dan origin frontend terdaftar', () => {
    const config = readConfig({ ...env, CORS_ORIGINS: 'https://ui.example.org' });
    expect(config.origins).toEqual(['https://ui.example.org', 'https://fintrack-123.example.org', 'https://fintrack.example.org']);
    expect(readConfig({ ...env, VERCEL_ENV: 'preview' }).origins).toEqual(['https://fintrack-123.example.org']);
    expect(() => readConfig({ ...env, CORS_ORIGINS: 'https://*.example.org' })).toThrow();
    expect(() => readConfig({ ...env, CORS_ORIGINS: 'http://localhost:5173' })).toThrow();
});

test('Produksi memuat CA dari environment, menjaga verifikasi dan membatasi pool', () => {
    checkProduction(env);
    const db = databaseConfig(env);
    expect(db.dialectOptions.ssl).toEqual({ rejectUnauthorized: true, ca: rootCertificates[0] });
    expect(db.pool).toMatchObject({ min: 0, max: 2 });
    expect(authConfig({ ...env, NODE_ENV: undefined }).cookie.secure).toBe(true);
});

test.each([
    { JWT_SECRET: '' }, { DATABASE_URL: '' }, { DATABASE_URL: env.DATABASE_URL.replace('6543', '5432') },
    { DB_CA_CERT: 'invalid' }, { DB_POOL_MAX: 0 }, { DB_POOL_MAX: 51 },
])('Validasi produksi menolak konfigurasi salah tanpa membocorkan URL', patch => {
    expect(() => checkProduction({ ...env, ...patch })).toThrow();
    try { checkProduction({ ...env, ...patch }); } catch (error) {
        expect(error.message).not.toContain(env.DATABASE_URL);
    }
});
