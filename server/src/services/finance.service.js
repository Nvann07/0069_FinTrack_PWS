const { UniqueConstraintError, ForeignKeyConstraintError } = require('sequelize');

function failure(status, message) {
    return Object.assign(new Error(message), { status });
}

function resource(label, repo, decorate = async (_, rows) => rows) {
    async function one(userId, row) {
        if (!row) throw failure(404, label + ' tidak ditemukan');
        return (await decorate(userId, [row]))[0];
    }
    async function list(userId, filters) {
        const data = await repo.list(userId, filters);
        data.items = await decorate(userId, data.items);
        return data;
    }
    async function detail(userId, id) {
        return one(userId, await repo.find(userId, id));
    }
    async function save(userId, input, id) {
        try {
            const row = await repo.save(userId, input, id);
            return await one(userId, row);
        } catch (error) {
            if (error instanceof ForeignKeyConstraintError || error.parent?.code === '23503') {
                throw failure(400, 'Dompet atau kategori tidak tersedia untuk operasi ini');
            }
            if (error instanceof UniqueConstraintError) throw failure(409, label + ' sudah ada untuk periode ini');
            if (error.parent?.code === '22003') throw failure(409, 'Saldo melebihi kapasitas penyimpanan');
            throw error;
        }
    }
    async function remove(userId, id) {
        try {
            if (!await repo.remove(userId, id)) throw failure(404, label + ' tidak ditemukan');
        } catch (error) {
            if (error.parent?.code === '22003') throw failure(409, 'Saldo melebihi kapasitas penyimpanan');
            throw error;
        }
    }
    return { list, detail, save, remove };
}

module.exports = { resource, failure };
