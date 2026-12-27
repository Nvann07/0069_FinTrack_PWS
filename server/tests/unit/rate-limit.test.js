const { randomBytes } = require('node:crypto');
const { PostgresStore } = require('../../src/repositories/rate-limit.store');
process.env.JWT_SECRET = randomBytes(32).toString('hex');

test('Instance berbagi kunci per endpoint tanpa menyimpan alamat asli', async () => {
    const query = jest.fn().mockResolvedValue([{ totalHits: 1, resetTime: new Date() }]);
    for (const endpoint of ['login', 'login', 'register']) {
        const store = new PostgresStore(endpoint, () => ({ query }));
        store.init({ windowMs: 900000 });
        await store.increment('192.0.2.1');
    }
    const keys = query.mock.calls.map(call => call[1].bind.bucket);
    expect(keys[0]).toBe(keys[1]);
    expect(keys[0]).not.toBe(keys[2]);
    expect(keys[0]).toMatch(/^[a-f0-9]{64}$/);
    expect(JSON.stringify(query.mock.calls)).not.toContain('192.0.2.1');
});

test('Galat database diteruskan tanpa mengabaikan batas autentikasi', async () => {
    const store = new PostgresStore('login', () => ({ query: jest.fn().mockRejectedValue(new Error('offline')) }));
    store.init({ windowMs: 900000 });
    await expect(store.increment('192.0.2.1')).rejects.toThrow('offline');
});
