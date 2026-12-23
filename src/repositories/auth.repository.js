const { Op, fn, col, where } = require('sequelize');
const { connect } = require('../config/database');
const { initModels } = require('../models');

let store;

function repository() {
    if (store) return store;
    const db = connect();
    const { User, RefreshToken } = initModels(db);
    const active = () => ({ revokedAt: null, expiresAt: { [Op.gt]: new Date() } });
    store = {
        db,
        createUser: data => User.create(data),
        loginUser: email => User.unscoped().findOne({ where: where(fn('lower', col('email')), email) }),
        createSession: (data, transaction) => RefreshToken.create(data, { transaction }),
        lockSession: (tokenHash, transaction) => RefreshToken.findOne({
            where: { tokenHash, ...active() }, transaction, lock: transaction.LOCK.UPDATE,
        }),
        getUser: (id, transaction) => User.findByPk(id, { transaction }),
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
