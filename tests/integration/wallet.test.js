const request = require('supertest');
const { randomUUID } = require('node:crypto');
const app = require('../../src/app');
const auth = require('../../src/services/auth.service');
const repo = require('../../src/repositories/wallet.repository');

jest.mock('../../src/services/auth.service');
jest.mock('../../src/repositories/wallet.repository');

const account = { id: randomUUID(), role: 'user', isActive: true };
const base = '/api/v1/wallets';
const id = randomUUID();
const api = (method, url = '') => request(app)[method](base + url).set('Authorization', 'Bearer test');
const input = { name: 'Tunai', type: 'cash' };

beforeEach(() => {
    jest.clearAllMocks();
    auth.authenticate.mockResolvedValue(account);
});

test.each(['get', 'post', 'patch', 'delete'])('Menolak %s tanpa sesi', async method => {
    const path = ['patch', 'delete'].includes(method) ? base + '/' + id : base;
    await request(app)[method](path).expect(401);
});

test('Menolak akun nonaktif', async () => {
    auth.authenticate.mockResolvedValueOnce({ ...account, isActive: false });
    await api('get').expect(403);
    expect(repo.list).not.toHaveBeenCalled();
});

test.each([
    { name: '  ' }, { type: 'crypto' }, { userId: randomUUID() },
    { balance: '1.001' }, { balance: '100000000000000000' },
    { balance: '1e6' }, { balance: 1.005 }, { balance: 1e18 },
])('Menolak masukan pembuatan dompet %j', async fields => {
    await api('post').send({ ...input, ...fields }).expect(400);
    expect(repo.create).not.toHaveBeenCalled();
});

test.each(['99999999999999999.99', '-10.25', 10000])('Menerima saldo awal %s', async balance => {
    await api('post').send({ ...input, balance }).expect(201);
    expect(repo.create).toHaveBeenCalledWith(account.id, { ...input, balance });
});

test.each([{}, { balance: '10' }, { userId: randomUUID() }])('Membatasi pembaruan %j', async body => {
    await api('patch', '/' + id).send(body).expect(400);
    expect(repo.update).not.toHaveBeenCalled();
});

test.each(['?limit=101', '?page=0', '?type=other', '?userId=other', '/bukan-uuid'])(
    'Menolak parameter %s', async url => {
        await api('get', url).expect(400);
    }
);

test('Daftar kosong memakai pagination bawaan', async () => {
    repo.list.mockResolvedValueOnce({ rows: [], count: 0 });
    const response = await api('get').expect(200).expect('Cache-Control', 'no-store');
    expect(response.body.data).toEqual({
        items: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
    });
});

test('Admin tetap memakai id sendiri saat meminta dompet', async () => {
    auth.authenticate.mockResolvedValueOnce({ ...account, role: 'admin' });
    repo.find.mockResolvedValueOnce(null);
    await api('get', '/' + id).expect(404);
    expect(repo.find).toHaveBeenCalledWith(account.id, id);
});
