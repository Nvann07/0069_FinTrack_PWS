function authConfig(env = process.env) {
    const secure = env.NODE_ENV === 'production' || (env.VERCEL === '1' && env.VERCEL_ENV !== 'development');
    const sameSite = env.COOKIE_SAME_SITE || 'lax';
    const raw = env.JWT_SECRET || '';
    const secret = Buffer.from(raw, /^[a-f0-9]{64}$/i.test(raw) ? 'hex' : 'utf8');
    if (secret.length < 32) throw new Error('JWT_SECRET membutuhkan minimal 32 byte acak');
    if (!['lax', 'strict', 'none'].includes(sameSite) || (!secure && sameSite === 'none')) {
        throw new Error('COOKIE_SAME_SITE tidak valid untuk lingkungan ini');
    }
    return {
        secret, accessSeconds: 900,
        cookie: { httpOnly: true, secure, sameSite, path: '/api/v1/auth' },
        refreshMs: 7 * 24 * 60 * 60 * 1000,
    };
}

module.exports = { authConfig };
