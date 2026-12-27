const request = require('supertest');
const { randomUUID } = require('node:crypto');
const { UniqueConstraintError, ForeignKeyConstraintError } = require('sequelize');
const app = require('../../src/app');
const auth = require('../../src/services/auth.service');
const repo = require('../../src/repositories/category.repository');

jest.mock('../../src/services/auth.service');
jest.mock('../../src/repositories/category.repository');

const user = { id: randomUUID(), role: 'user', isActive: true };
const base = '/api/v1/categories';
const id = randomUUID();
const path = '/' + id;
const api = (method, suffix = '') => request(app)[method](base + suffix).set('Authorization', 'Bearer test');

beforeEach(() => {
    jest.resetAllMocks();
    auth.authenticate.mockResolvedValue(user);
});

test.each([['get', ''], ['get', path], ['post', ''], ['patch', path], ['delete', path]])(
    'Menolak %s %s tanpa autentikasi', async (method, suffix) => {
        await request(app)[method](base + suffix).expect(401);
    }
);

test('Menolak akun nonaktif', async () => {
    auth.authenticate.mockResolvedValueOnce({ ...user, isActive: false });
    await api('get').expect(403);
    expect(repo.list).not.toHaveBeenCalled();
});

test.each(['income', 'expense'])('Membuat kategori %s dengan nama yang dirapikan', async type => {
    const data = { name: 'Bonus', type };
    repo.create.mockResolvedValueOnce({ ...data, id });
    const res = await api('post').send({ ...data, name: ' Bonus ' }).expect(201);
    expect(repo.create).toHaveBeenCalledWith(user.id, data);
    expect(res.body.data).toEqual({ ...data, id });
});

test.each([{ name: ' ' }, { name: 'a'.repeat(101) }, { type: 'bank' }, { userId: randomUUID() },
    { balance: 5000 }, { name: 'a\u0000b' }])('Menolak data %j', async fields => {
    await api('post').send({ name: 'Belanja', type: 'expense', ...fields }).expect(400);
    expect(repo.create).not.toHaveBeenCalled();
});

test.each([{}, { userId: randomUUID() }, { type: 'transfer' }])('Menolak PATCH %j', async fields => {
    await api('patch', path).send(fields).expect(400);
    expect(repo.update).not.toHaveBeenCalled();
});

test.each(['?limit=101', '?page=0', '?type=bank', '?userId=other', '/bukan-uuid'])(
    'Menolak parameter %s', async suffix => {
        await api('get', suffix).expect(400);
    }
);

test('Menerapkan filter dan pagination pada pengguna aktif', async () => {
    repo.list.mockResolvedValueOnce({ rows: [{ id }], count: 3 });
    const res = await api('get', '?search=Kas&type=income&page=2&limit=2')
        .expect('Cache-Control', 'no-store').expect(200);
    expect(repo.list).toHaveBeenCalledWith(user.id, { search: 'Kas', type: 'income', page: 2, limit: 2 });
    expect(res.body.data.pagination).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 });
});

test('Daftar kosong tetap menyertakan pagination', async () => {
    repo.list.mockResolvedValueOnce({ rows: [], count: 0 });
    const res = await api('get').expect(200);
    expect(res.body.data).toEqual({ items: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 0 } });
});

test('Menolak nama ganda dan perubahan tipe atau penghapusan kategori terpakai', async () => {
    repo.create.mockRejectedValueOnce(new UniqueConstraintError());
    await api('post').send({ name: 'Bonus', type: 'income' }).expect(409);
    repo.update.mockRejectedValueOnce(new ForeignKeyConstraintError());
    await api('patch', path).send({ type: 'income' }).expect(409);
    repo.remove.mockRejectedValueOnce(new ForeignKeyConstraintError());
    await api('delete', path).expect(409);
});

test('Admin tetap dibatasi ke ID akun sendiri', async () => {
    auth.authenticate.mockResolvedValue({ ...user, role: 'admin' });
    await api('get', path).expect(404);
    await api('patch', path).send({ name: 'Baru' }).expect(404);
    await api('delete', path).expect(404);
    expect(repo.find).toHaveBeenCalledWith(user.id, id);
    expect(repo.update).toHaveBeenCalledWith(user.id, id, { name: 'Baru' });
    expect(repo.remove).toHaveBeenCalledWith(user.id, id);
});
