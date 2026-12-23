const request = require('supertest');
const { randomUUID } = require('node:crypto');
const app = require('../../src/app');
const auth = require('../../src/services/auth.service');
const { goals } = require('../../src/services/progress.service');
jest.mock('../../src/services/auth.service');

const budget = { categoryId: randomUUID(), period: '2026-12', amount: '10' };
const goal = { name: 'Buku', deadline: '2027-01-01', targetAmount: '20' };
beforeEach(() => { auth.authenticate.mockResolvedValue({ id: randomUUID(), role: 'admin', isActive: true }); });

test.each(['budgets', 'saving-goals'])('Akses %s memerlukan sesi', async path => {
    await request(app).get('/api/v1/' + path).expect(401);
});

test.each([{ period: '2026-00' }, { period: '2026-01-02' }, { amount: 0 }, { categoryId: 'x' },
    { userId: randomUUID() }, { categoryType: 'income' }])('Menolak anggaran %j', async patch => {
    await request(app).post('/api/v1/budgets').set('Authorization', 'Bearer test')
        .send({ ...budget, ...patch }).expect(400);
});

test.each([{ name: '' }, { targetAmount: '0' }, { savedAmount: '-1' }, { savedAmount: '2.999' },
    { userId: randomUUID() }, { deadline: '2027-02-29' }])('Menolak target %j', async patch => {
    await request(app).post('/api/v1/saving-goals').set('Authorization', 'Bearer test')
        .send({ ...goal, ...patch }).expect(400);
});

test('Kemajuan tidak dibatasi 100 persen dan sisa tidak negatif', () => {
    const [result] = goals(null, [{ ...goal, savedAmount: '25.00', toJSON: () => goal }]);
    expect(result).toMatchObject({ remaining: '0.00', progressPercent: '125.00', achieved: true });
});
