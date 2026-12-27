const { listByName } = require('./named-list');
const { getDatabase } = require('../models/database');

const categories = () => getDatabase().models.Category;

function list(userId, filters) {
    return listByName(categories(), userId, filters);
}

function create(userId, { name, type }) {
    return categories().create({ userId, name, type });
}

function find(userId, id) {
    return categories().findOne({ where: { userId, id } });
}

async function update(userId, id, changes) {
    const [, rows] = await categories().update(changes, {
        fields: ['name', 'type'], where: { userId, id }, returning: true,
    });
    return rows[0];
}

function remove(userId, id) {
    return categories().destroy({ where: { userId, id } });
}

module.exports = { list, create, find, update, remove };
