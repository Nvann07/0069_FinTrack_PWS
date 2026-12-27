const assert = require('node:assert/strict');

async function exerciseReport(api, foreign, cash, income) {
    const entries = [];
    for (const transactionDate of ['2026-01-31', '2026-02-28']) {
        const result = await api('post', 'transactions').send({
            walletId: cash.id, categoryId: income.id, amount: '100.50', transactionDate,
        }).expect(201);
        entries.push(result.body.data.id);
    }
    const dashboard = (await api('get', 'dashboard?month=2&year=2026').expect(200)).body.data;
    assert.deepEqual(dashboard.summary, { income: '100.50', expense: '25.25', cashflow: '75.25' });
    assert.equal(dashboard.previous.income, '100.50');
    assert.equal(dashboard.totalSavings, '50.50');
    assert.equal(dashboard.totalBalance, '12496.25');
    assert.equal(dashboard.budgets[0].spent, '25.25');
    assert.equal(dashboard.recentTransactions.length, 2);
    assert.equal(dashboard.categories.length, 2);
    const year = (await api('get', 'reports?year=2026').expect(200)).body.data;
    assert.equal(year.monthly.length, 12);
    assert.equal(year.monthly[2].cashflow, '-25.25');
    assert.equal(year.monthly[3].income, '0.00');
    const day = (await api('get', 'reports?from=2026-02-28&to=2026-02-28').expect(200)).body.data;
    assert.equal(day.summary.cashflow, '100.50');
    assert.equal(day.daily.length, 1);
    const empty = (await foreign('get', 'dashboard?year=2026').expect(200)).body.data;
    assert.equal(empty.totalSavings, '0.00');
    assert.equal(empty.summary.income, '0.00');
    assert.equal(empty.recentTransactions.length, 0);
    for (const id of entries) await api('delete', 'transactions/' + id).expect(200);
    console.log('Lulus dashboard, agregasi kategori, kas, perbandingan periode dan isolasi laporan');
}

module.exports = { exerciseReport };
