const { Op } = require('sequelize');
const { getDatabase } = require('../models/database');
const { contains, pagination } = require('../repositories/finance.repository');
const { failure } = require('./finance.service');

const attributes = ['id', 'name', 'email', 'role', 'isActive', 'createdAt', 'updatedAt'];

async function list({ search, status, page, limit }) {
    const where = {};
    if (search) where[Op.or] = [{ name: contains(search) }, { email: contains(search) }];
    if (status) where.isActive = status === 'active';
    const { rows, count } = await getDatabase().models.User.findAndCountAll({
        where, attributes, order: [['createdAt', 'DESC'], ['id', 'DESC']],
        limit, offset: (page - 1) * limit,
    });
    return { items: rows, pagination: pagination({ page, limit }, count) };
}

async function detail(id, transaction) {
    const user = await getDatabase().models.User.findByPk(id, {
        attributes, transaction, lock: transaction?.LOCK.UPDATE,
    });
    if (!user) throw failure(404, 'Akun tidak ditemukan');
    return user;
}

async function changeStatus(actorId, id, isActive) {
    if (actorId === id.toLowerCase() && !isActive) {
        throw failure(409, 'Admin tidak dapat menonaktifkan akun sendiri');
    }
    const db = getDatabase();
    return db.transaction(async transaction => {
        const account = await detail(id, transaction);
        await account.update({ isActive }, { transaction });
        if (!isActive) {
            await db.models.RefreshToken.update({ revokedAt: db.fn('NOW') }, {
                where: { userId: account.id, revokedAt: null }, transaction,
            });
        }
        return account;
    });
}

module.exports = { list, detail, changeStatus };
