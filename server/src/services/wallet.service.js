const { UniqueConstraintError, ForeignKeyConstraintError } = require('sequelize');
const repo = require('../repositories/wallet.repository');

function failure(status, message) {
    return Object.assign(new Error(message), { status });
}

function requireWallet(result) {
    if (!result) throw failure(404, 'Dompet tidak ditemukan');
    return result;
}

async function list(userId, filters) {
    const { rows, count } = await repo.list(userId, filters);
    const { page, limit } = filters;
    return {
        items: rows,
        pagination: { page, limit, total: count, totalPages: Math.ceil(count / limit) },
    };
}

async function save(userId, input, id) {
    try {
        if (id) return requireWallet(await repo.update(userId, id, input));
        return await repo.create(userId, input);
    } catch (error) {
        if (error instanceof UniqueConstraintError) {
            throw failure(409, 'Nama dompet sudah digunakan');
        }
        throw error;
    }
}

async function detail(userId, id) {
    return requireWallet(await repo.find(userId, id));
}

async function remove(userId, id) {
    try {
        requireWallet(await repo.remove(userId, id));
    } catch (error) {
        if (error instanceof ForeignKeyConstraintError) {
            throw failure(409, 'Dompet yang memiliki transaksi tidak dapat dihapus');
        }
        throw error;
    }
}

module.exports = { list, save, detail, remove };
