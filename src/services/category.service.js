const { UniqueConstraintError, ForeignKeyConstraintError } = require('sequelize');
const repo = require('../repositories/category.repository');

function failure(status, message) {
    return Object.assign(new Error(message), { status });
}

function requireCategory(result) {
    if (!result) throw failure(404, 'Kategori tidak ditemukan');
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
        if (id) return requireCategory(await repo.update(userId, id, input));
        return await repo.create(userId, input);
    } catch (error) {
        if (error instanceof UniqueConstraintError) {
            throw failure(409, 'Nama kategori sudah digunakan untuk tipe ini');
        }
        if (id && error instanceof ForeignKeyConstraintError) {
            throw failure(409, 'Tipe kategori yang digunakan transaksi atau anggaran tidak dapat diubah');
        }
        throw error;
    }
}

async function detail(userId, id) {
    return requireCategory(await repo.find(userId, id));
}

async function remove(userId, id) {
    try {
        requireCategory(await repo.remove(userId, id));
    } catch (error) {
        if (error instanceof ForeignKeyConstraintError) {
            throw failure(409, 'Kategori yang digunakan transaksi atau anggaran tidak dapat dihapus');
        }
        throw error;
    }
}

module.exports = { list, save, detail, remove };
