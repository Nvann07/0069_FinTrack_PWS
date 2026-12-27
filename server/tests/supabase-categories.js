const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');

const api = session => (method, suffix = '') =>
    request(app)[method]('/api/v1/categories' + suffix)
        .set('Authorization', 'Bearer ' + session.body.data.accessToken);

// Gunakan kedua akun sementara dan dompet dari pengujian integrasi.
async function exerciseCategories(db, session, second, other, wallet) {
    const { Budget, Transaction } = db.models;
    const own = api(session);
    const foreign = api(second);
    const input = { name: 'Bonus', type: 'income' };
    const created = await own('post').send(input).expect(201);
    const id = created.body.data.id;
    const path = '/' + id;
    await own('post').send({ ...input, name: ' bonus ' }).expect(409);
    const expense = await own('post').send({ ...input, type: 'expense' }).expect(201);
    const expensePath = '/' + expense.body.data.id;
    await own('patch', expensePath).send({ type: 'income' }).expect(409);
    const result = await own('get', '?search=BoNu&type=income').expect(200);
    assert.equal(result.body.data.items[0].id, id);
    assert.equal(result.body.data.pagination.total, 1);
    const page = await own('get', '?limit=1&page=2').expect(200);
    assert.deepEqual(page.body.data.pagination, { page: 2, limit: 1, total: 2, totalPages: 2 });
    assert.equal(page.body.data.items[0].id, id);
    console.log('Lulus kategori unik per tipe, pencarian, filter dan pagination');

    await foreign('post').send(input).expect(201);
    try {
        for (const role of ['user', 'admin']) {
            if (role === 'admin') await other.update({ role });
            const list = await foreign('get').expect(200);
            assert.equal(list.body.data.pagination.total, 1);
            assert.equal(list.body.data.items[0].userId, other.id);
            await foreign('get', path).expect(404);
            await foreign('patch', path).send({ name: 'Ditolak' }).expect(404);
            await foreign('delete', path).expect(404);
        }
    } finally {
        await other.update({ role: 'user' });
    }
    console.log('Lulus isolasi kategori pengguna dan admin');

    await own('patch', path).send({ name: 'Bonus_100%' }).expect(200);
    assert.equal((await own('get', '?search=_100%25')).body.data.pagination.total, 1);
    const item = await Transaction.create({
        userId: wallet.userId, walletId: wallet.id, categoryId: id,
        transactionDate: '2026-01-01', amount: '125.25',
    });
    assert.equal(item.categoryType, 'income');
    await own('patch', path).send({ type: 'expense' }).expect(409);
    await own('delete', path).expect(409);
    await own('patch', path).send({ name: 'Insentif' }).expect(200);
    assert.equal((await own('get', path).expect(200)).body.data.name, 'Insentif');
    await item.destroy();

    const budget = await Budget.create({
        userId: wallet.userId, categoryId: expense.body.data.id,
        period: '2026-01-01', amount: '10000',
    });
    await own('patch', expensePath).send({ type: 'income' }).expect(409);
    await own('delete', expensePath).expect(409);
    await budget.destroy();
    const changed = await own('patch', expensePath).send({ type: 'income' }).expect(200);
    assert.equal(changed.body.data.type, 'income');
    await own('delete', expensePath).expect(200);
    await own('delete', path).expect(200);
    await own('get', path).expect(404);
    assert.equal((await own('get')).body.data.pagination.total, 0);
    console.log('Lulus proteksi transaksi dan anggaran, perubahan nama, tipe dan penghapusan');
}

module.exports = { exerciseCategories };
