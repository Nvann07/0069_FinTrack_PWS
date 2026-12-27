const { Op, fn, col, where } = require('sequelize');
const { getDatabase } = require('../models/database');

let store;

function repository() {
    if (store) return store;
    const db = getDatabase();
    const { User, RefreshToken } = db.models;
    const active = () => ({ revokedAt: null, expiresAt: { [Op.gt]: new Date() } });
    store = {
        db,
        createUser: data => User.create(data),
        loginUser: email => User.unscoped().findOne({ where: where(fn('lower', col('email')), email) }),
        createSession: (data, transaction) => RefreshToken.create(data, { transaction }),
        lockSession: (tokenHash, transaction) => RefreshToken.findOne({
            where: { tokenHash, ...active() }, transaction, lock: transaction.LOCK.UPDATE,
        }),
        sessionOwner: tokenHash => RefreshToken.findOne({ attributes: ['userId'], where: { tokenHash, ...active() } }),
        lockUser: (id, transaction) => User.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE }),
        sessionUser: async (userId, id) => {
            const session = await RefreshToken.findOne({
                where: { userId, id, ...active() }, include: [{ model: User, required: true }],
            });
            return session?.User;
        },
        revoke: tokenHash => RefreshToken.update({ revokedAt: new Date() }, {
            where: { tokenHash, revokedAt: null },
        }),
    };
    return store;
}

module.exports = { repository };
