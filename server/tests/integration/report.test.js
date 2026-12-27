const request = require('supertest');
const { randomUUID } = require('node:crypto');
const { periods, totals } = require('../../src/services/report.service');
const auth = require('../../src/services/auth.service');
const app = require('../../src/app');
jest.mock('../../src/services/auth.service');

test('Bulan kabisat dibandingkan dengan bulan kalender sebelumnya', () => {
    expect(periods({ year: 2024, month: 2 })).toEqual({
        from: '2024-02-01', to: '2024-02-29', previousFrom: '2024-01-01', previousTo: '2024-01-31',
    });
    expect(periods({ year: 2026 }).previousFrom).toBe('2025-01-01');
    expect(periods({ from: '2026-01-01', to: '2026-01-03' }).previousFrom).toBe('2025-12-29');
});

test('Presisi arus kas melebihi batas bilangan bulat JavaScript', () => {
    expect(totals([{ type: 'income', amount: '9007199254740993.03' }, { type: 'expense', amount: '0.05' }])
        .cashflow).toBe('9007199254740992.98');
});

test.each(['reports', 'dashboard'])('Akses privat untuk %s', async path => {
    await request(app).get('/api/v1/' + path).expect(401);
});

test.each(['view=invalid', 'month=13', 'year=123', 'from=2026-01-01', 'userId=x', 'from=2026-02-01&to=2026-01-01',
    'month=1&from=2026-01-01&to=2026-01-02', 'from=2024-01-01&to=2026-01-01'])(
    'Menolak periode %s', async query => {
        auth.authenticate.mockResolvedValueOnce({ id: randomUUID(), role: 'user', isActive: true });
        await request(app).get('/api/v1/reports?' + query).set('Authorization', 'Bearer test').expect(400);
    }
);
