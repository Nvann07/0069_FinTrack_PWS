const { listByName } = require('./named-list');
const { getDatabase } = require('../models/database');

const wallets = () => getDatabase().models.Wallet;

function list(userId, filters) {
    return listByName(wallets(), userId, filters);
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
