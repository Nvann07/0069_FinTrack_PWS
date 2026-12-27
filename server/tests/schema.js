const { randomUUID } = require('node:crypto');
const { connect } = require('../src/config/database');
const { initModels } = require('../src/models');

if (process.env.NODE_ENV !== 'test' || process.env.DB_NAME !== 'fintrack_test' ||
    process.env.DB_HOST !== '127.0.0.1') throw new Error('Gunakan npm run test:db');
const db = connect();
const { User, RefreshToken, Wallet, Category, Transaction, Budget, SavingGoal } = initModels(db);
const account = email => ({ name: 'Penguji', email, passwordHash: randomUUID() });
let userId, otherId, wallet, bank, income, expense;
const entry = fields => ({
    userId, walletId: wallet.id, categoryId: income.id,
    transactionDate: '2026-01-01', amount: '100.25', ...fields,
});

beforeAll(async () => {
    await db.authenticate();
    userId = (await User.create(account('a@example.org'))).id;
    otherId = (await User.create(account('b@example.org'))).id;
    wallet = await Wallet.create({ userId, name: 'Tunai', type: 'cash' });
    bank = await Wallet.create({ userId, name: 'Bank', type: 'bank' });
    income = await Category.create({ userId, name: 'Gaji', type: 'income' });
    expense = await Category.create({ userId, name: 'Makan', type: 'expense' });
});
afterAll(() => db.close());

test('Seeder menghasilkan saldo dan relasi yang benar pada akun nonaktif', async () => {
    const fixture = await User.findOne({ where: { email: 'fixture@fintrack.invalid' }, include: [Wallet] });
    expect(fixture.isActive).toBe(false);
    expect(fixture.Wallets[0].balance).toBe('485000.00');
    expect(await fixture.countBudgets()).toBe(1);
    expect(await fixture.countSavingGoals()).toBe(1);
});

test('Peran bawaan, email unik lintas kapital dan hash tersembunyi', async () => {
    const user = await User.findByPk(userId);
    expect(user.role).toBe('user');
    expect(user.passwordHash).toBeUndefined();
    await expect(User.create(account('A@example.org'))).rejects.toMatchObject({ parent: { code: '23505' } });
    await expect(user.update({ role: 'root' })).rejects.toMatchObject({ parent: { code: '23514' } });
});

test('Sesi menolak kedaluwarsa awal dan duplikasi hash', async () => {
    const data = { userId, tokenHash: randomUUID(), expiresAt: new Date(Date.now() + 60000) };
    await expect(RefreshToken.create({ ...data, expiresAt: new Date(0) })).rejects.toThrow();
    const token = await RefreshToken.create(data);
    expect((await RefreshToken.findByPk(token.id)).tokenHash).toBeUndefined();
    await expect(RefreshToken.create(data)).rejects.toThrow();
});

test('Menolak dompet dan kategori lintas pengguna', async () => {
    const foreign = await Wallet.create({ userId: otherId, name: 'Tunai', type: 'cash' });
    const category = await Category.create({ userId: otherId, name: 'Makan', type: 'expense' });
    for (const fields of [{ walletId: foreign.id }, { categoryId: category.id }]) {
        await expect(Transaction.create(entry(fields))).rejects.toMatchObject({ parent: { code: '23503' } });
    }
    await expect(Budget.create({ userId, categoryId: category.id, amount: '1', period: '2026-01-01' })).rejects.toThrow();
});

test('Anggaran unik per bulan dan khusus pengeluaran', async () => {
    const budget = { userId, categoryId: expense.id, amount: '10', period: '2026-01-01' };
    await Budget.create(budget);
    for (const fields of [{}, { categoryId: income.id }, { period: '2026-02-02' }, { period: '2026-02-01', amount: 0 }]) {
        await expect(Budget.create({ ...budget, ...fields })).rejects.toThrow();
    }
});

test('Tipe mengikuti kategori, saldo presisi, mutasi lintas dompet dan penghapusan', async () => {
    const item = await Transaction.create(entry({ categoryType: 'expense' }));
    expect(item.categoryType).toBe('income');
    expect((await wallet.reload()).balance).toBe('100.25');
    await expect(income.update({ type: 'expense' })).rejects.toThrow();
    await expect(wallet.destroy()).rejects.toThrow();
    await item.update({ walletId: bank.id, categoryId: expense.id, amount: '25.15' });
    expect((await wallet.reload()).balance).toBe('0.00');
    expect((await bank.reload()).balance).toBe('-25.15');
    await item.destroy();
    expect((await bank.reload()).balance).toBe('0.00');
});

test('Rollback dan nominal tidak valid tidak mengubah saldo', async () => {
    await expect(db.transaction(async transaction => {
        await Transaction.create(entry(), { transaction });
        throw new Error('Batalkan');
    })).rejects.toThrow('Batalkan');
    for (const amount of ['0', '-1', 'NaN']) await expect(Transaction.create(entry({ amount }))).rejects.toThrow();
    expect((await wallet.reload()).balance).toBe('0.00');
});

test('Pembaruan bersamaan tidak menghilangkan saldo', async () => {
    const rows = await Promise.all(Array.from({ length: 5 }, () => Transaction.create(entry())));
    expect((await wallet.reload()).balance).toBe('501.25');
    await Promise.all(rows.map(item => item.destroy()));
});

test('Tabungan independen dari dompet dan menolak dana negatif', async () => {
    const goal = await SavingGoal.create({ userId, name: 'Buku', targetAmount: '100', deadline: '2027-01-01' });
    await goal.update({ savedAmount: '50' });
    await expect(goal.update({ savedAmount: '-1' })).rejects.toThrow();
    expect((await wallet.reload()).balance).toBe('0.00');
});

test('Tujuh model memiliki kolom yang sama dengan hasil migration', async () => {
    expect(Object.keys(db.models)).toHaveLength(7);
    for (const model of Object.values(db.models)) {
        const columns = await db.getQueryInterface().describeTable(model.tableName);
        const fields = Object.values(model.getAttributes()).map(attr => attr.field);
        expect(Object.keys(columns).sort()).toEqual(fields.sort());
    }
});

test('Pengeluaran di atas anggaran tetap masuk dan dapat dibatalkan', async () => {
    const category = await Category.create({ userId, name: 'Bensin', type: 'expense' });
    await Budget.create({ userId, categoryId: category.id, amount: '10', period: '2026-01-01' });
    const item = await Transaction.create(entry({ categoryId: category.id }));
    expect((await wallet.reload()).balance).toBe('-100.25');
    await item.destroy();
    expect((await wallet.reload()).balance).toBe('0.00');
});

test('Seluruh tabel aplikasi membatasi akses role nonpemilik tanpa policy', async () => {
    const [tables] = await db.query("SELECT relname FROM pg_class WHERE relnamespace = 'public'::regnamespace AND relrowsecurity");
    expect(tables.map(row => row.relname).sort()).toEqual(['SequelizeMeta', ...Object.values(db.models).map(model => model.tableName)].sort());
});
