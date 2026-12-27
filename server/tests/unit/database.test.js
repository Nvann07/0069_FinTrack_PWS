const { databaseConfig, connect } = require('../../src/config/database');

const env = { DB_HOST: 'localhost', DB_NAME: 'fintrack', DB_USER: 'tester', DB_PASSWORD: 'test-only' };

test('Sequelize menggunakan PostgreSQL dengan port bawaan', async () => {
    const db = connect(env);
    expect(db.getDialect()).toBe('postgres');
    expect(db.config.port).toBe(5432);
    await db.close();
});

test('Produksi memverifikasi sertifikat TLS', () => {
    const prod = { ...env, NODE_ENV: 'production' };
    expect(() => databaseConfig(prod)).toThrow('DB_SSL');
    expect(databaseConfig({ ...prod, DB_SSL: 'true' }).dialectOptions.ssl.rejectUnauthorized).toBe(true);
});

test('Menolak database tes yang tidak terpisah dan kredensial kosong', () => {
    expect(() => databaseConfig({ ...env, NODE_ENV: 'test' })).toThrow('_test');
    expect(() => databaseConfig({ ...env, DB_PASSWORD: '' })).toThrow('DB_PASSWORD');
});

test('DATABASE_URL mengutamakan TLS dan tidak dipakai dalam tes', () => {
    const pass = require('node:crypto').randomUUID() + '#';
    const DATABASE_URL = 'postgresql://tester:' + encodeURIComponent(pass) + '@example.org:6543/postgres?sslmode=require';
    const config = databaseConfig({ ...env, DATABASE_URL, DB_SSL: 'false' });
    expect(config.port).toBe(6543);
    expect(config.password).toBe(pass);
    expect(config.dialectOptions.ssl.rejectUnauthorized).toBe(true);
    expect(databaseConfig({ ...env, DATABASE_URL, NODE_ENV: 'test', DB_NAME: 'fintrack_test' }).host).toBe('localhost');
    expect(() => databaseConfig({ DATABASE_URL: 'invalid' })).toThrow('DATABASE_URL tidak valid');
});
