const { randomBytes } = require('node:crypto');
const { authConfig } = require('../../src/config/auth');
const env = { JWT_SECRET: randomBytes(32).toString('hex') };

test('Konfigurasi autentikasi menolak secret yang tidak lengkap', () => {
    expect(() => authConfig({})).toThrow('JWT_SECRET');
    expect(() => authConfig({ JWT_SECRET: 'abc' })).toThrow('JWT_SECRET');
});

test('Cookie lintas situs memerlukan Secure dan produksi', () => {
    const cross = { ...env, COOKIE_SAME_SITE: 'none' };
    expect(() => authConfig(cross)).toThrow('COOKIE_SAME_SITE');
    expect(authConfig({ ...cross, NODE_ENV: 'production' }).cookie)
        .toMatchObject({ secure: true, httpOnly: true, sameSite: 'none' });
    expect(authConfig(env).cookie.sameSite).toBe('lax');
});
