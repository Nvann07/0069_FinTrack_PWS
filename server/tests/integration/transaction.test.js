const request = require('supertest');
const { randomUUID } = require('node:crypto');
const app = require('../../src/app');
const auth = require('../../src/services/auth.service');
jest.mock('../../src/services/auth.service');

const base = '/api/v1/transactions';
const tx = { walletId: randomUUID(), categoryId: randomUUID(), transactionDate: '2026-01-01', amount: '10.05' };
const user = { id: randomUUID(), role: 'user', isActive: true };
beforeEach(() => { auth.authenticate.mockResolvedValue(user); });

test.each(['get', 'post', 'patch', 'delete'])('Transaksi %s memerlukan sesi', async method => {
    await request(app)[method](base + (['patch', 'delete'].includes(method) ? '/' + randomUUID() : '')).expect(401);
});

test.each([{ amount: 0 }, { amount: '0.00' }, { amount: -1 }, { amount: '1.001' }, { amount: '1e3' },
    { amount: 1.2 }, { walletId: 'x' }, { categoryId: null }, { type: 'income' }, { categoryType: 'expense' },
    { userId: randomUUID() }, { transactionDate: '2026-02-29' }, { description: 'a'.repeat(501) }])(
    'Menolak transaksi tidak valid %j', async patch => {
        await request(app).post(base).set('Authorization', 'Bearer test').send({ ...tx, ...patch }).expect(400);
    }
);

test.each(['?from=2026-04-01&to=2026-03-31', '?walletId=x', '?sort=amount', '?limit=101', '?type=bank', '?page=0', '/invalid'])(
    'Menolak filter atau ID transaksi %s', async suffix => {
        await request(app).get(base + suffix).set('Authorization', 'Bearer test').expect(400);
    }
);
