const { Op } = require('sequelize');
const { getDatabase } = require('../models/database');

function contains(text) {
    return { [Op.iLike]: '%' + text.replace(/[\\%_]/g, '\\$&') + '%' };
}

function dateFilter({ from, to }) {
    const filter = {};
    if (from) filter[Op.gte] = from;
    if (to) filter[Op.lte] = to;
    return filter;
}

function pagination({ page, limit }, count) {
    return { page, limit, total: count, totalPages: Math.ceil(count / limit) };
}

// Setiap operasi dibatasi pemilik, termasuk perubahan dan penghapusan satu baris.
function owned(modelName, queryOptions) {
    const model = () => getDatabase().models[modelName];
    async function list(userId, filters) {
        const { page, limit } = filters;
        const options = queryOptions(filters);
        const { rows, count } = await model().findAndCountAll({
            ...options, where: { ...options.where, userId }, limit, offset: (page - 1) * limit,
        });
        return { items: rows, pagination: pagination(filters, count) };
    }
    function find(userId, id) {
        return model().findOne({ where: { userId, id }, include: queryOptions({}).include });
    }
    async function save(userId, data, id) {
        if (!id) return model().create({ ...data, userId });
        const [, rows] = await model().update(data, { where: { userId, id }, returning: true });
        return rows[0];
    }
    function remove(userId, id) {
        return model().destroy({ where: { userId, id } });
    }
    return { list, find, save, remove };
}

module.exports = { owned, contains, dateFilter, pagination };
