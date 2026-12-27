const { QueryTypes } = require('sequelize');
const Decimal = require('decimal.js').clone({ precision: 50 });
const { getDatabase } = require('../models/database');

function percent(current, target) {
    return new Decimal(current).times(100).div(target).toFixed(2);
}

function goals(_, rows) {
    return rows.map(row => {
        const remaining = new Decimal(row.targetAmount).minus(row.savedAmount);
        return {
            ...row.toJSON(), progressPercent: percent(row.savedAmount, row.targetAmount),
            remaining: Decimal.max(remaining, 0).toFixed(2), achieved: remaining.lte(0),
        };
    });
}

async function budgets(userId, rows, transaction) {
    if (!rows.length) return [];
    // Satu agregasi hanya untuk anggaran yang terlihat pada halaman ini.
    const totals = await getDatabase().query(`
        SELECT b.id, c.name, COALESCE(SUM(t.amount), 0) AS spent
        FROM budgets b JOIN categories c ON c.id=b.category_id AND c.user_id=b.user_id
        LEFT JOIN transactions t ON t.user_id=b.user_id AND t.category_id=b.category_id
            AND t.category_type='expense' AND t.transaction_date>=b.period
            AND t.transaction_date < b.period + interval '1 month'
        WHERE b.user_id=$userId AND b.id=ANY($ids::uuid[])
        GROUP BY b.id, c.name`, {
        type: QueryTypes.SELECT, bind: { userId, ids: rows.map(row => row.id) }, transaction,
    });
    const byId = new Map(totals.map(item => [item.id, item]));
    return rows.map(row => {
        const total = byId.get(row.id);
        const spent = new Decimal(total?.spent || 0);
        return {
            ...row.toJSON(), categoryName: total?.name, spent: spent.toFixed(2),
            remaining: new Decimal(row.amount).minus(spent).toFixed(2),
            progressPercent: percent(spent, row.amount), overBudget: spent.gt(row.amount),
        };
    });
}

module.exports = { budgets, goals };
