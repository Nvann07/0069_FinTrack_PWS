const { Op } = require('sequelize');
const { getDatabase } = require('../models/database');

const wallets = () => getDatabase().models.Wallet;

function list(userId, { search, type, page, limit }) {
    const where = { userId };
    if (type) where.type = type;
    if (search) {
        // Karakter pencarian diperlakukan sebagai teks biasa, termasuk % dan _.
        const escaped = search.replace(/[\\%_]/g, '\\$&');
        where.name = { [Op.iLike]: '%' + escaped + '%' };
    }
    return wallets().findAndCountAll({
        where, limit, offset: (page - 1) * limit,
        order: [['createdAt', 'DESC'], ['id', 'DESC']],
    });
}

function create(userId, { name, type, balance }) {
    return wallets().create({ userId, name, type, balance });
}

function find(userId, id) {
    return wallets().findOne({ where: { userId, id } });
}

async function update(userId, id, changes) {
    const [, rows] = await wallets().update(changes, {
        fields: ['name', 'type'], where: { userId, id }, returning: true,
    });
    return rows[0];
}

function remove(userId, id) {
    return wallets().destroy({ where: { userId, id } });
}

module.exports = { list, create, find, update, remove };
