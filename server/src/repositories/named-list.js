const { Op } = require('sequelize');

function listByName(model, userId, { search, type, page, limit }) {
    const where = { userId };
    if (type) where.type = type;
    if (search) {
        // Karakter pencarian diperlakukan sebagai teks biasa, termasuk % dan _.
        const escaped = search.replace(/[\\%_]/g, '\\$&');
        where.name = { [Op.iLike]: '%' + escaped + '%' };
    }
    return model.findAndCountAll({
        where, limit, offset: (page - 1) * limit,
        order: [['createdAt', 'DESC'], ['id', 'DESC']],
    });
}

module.exports = { listByName };
