const { randomBytes } = require('node:crypto');
const bcrypt = require('bcrypt');
const { initModels } = require('../src/models');

const email = 'fixture@fintrack.invalid';

function checkEnvironment() {
    if (!['development', 'test'].includes(process.env.NODE_ENV)) {
        throw new Error('Seeder hanya untuk development atau test');
    }
}

module.exports = {
    async up({ sequelize }) {
        checkEnvironment();
        const { User, Wallet, Category, Transaction, Budget, SavingGoal } = initModels(sequelize);
        const passwordHash = await bcrypt.hash(randomBytes(32).toString('hex'), 12);
        await sequelize.transaction(async transaction => {
            const options = { transaction };
            const user = await User.create({ name: 'Akun Uji', email, passwordHash, isActive: false }, options);
            const userId = user.id;
            const wallet = await Wallet.create({ userId, name: 'Tunai', type: 'cash' }, options);
            const category = await Category.create({ userId, name: 'Transportasi', type: 'expense' }, options);
            const income = await Category.create({ userId, name: 'Gaji', type: 'income' }, options);
            await Transaction.bulkCreate([
                { userId, walletId: wallet.id, categoryId: income.id, amount: '500000', transactionDate: '2026-01-01' },
                { userId, walletId: wallet.id, categoryId: category.id, amount: '15000', transactionDate: '2026-01-02' },
            ], options);
            await Budget.create({ userId, categoryId: category.id, period: '2026-01-01', amount: '100000' }, options);
            await SavingGoal.create({ userId, name: 'Dana darurat', targetAmount: '1000000', deadline: '2027-01-01' }, options);
        });
    },

    async down({ sequelize }) {
        checkEnvironment();
        const { User, Wallet, Category, Transaction, Budget, SavingGoal } = initModels(sequelize);
        await sequelize.transaction(async transaction => {
            const user = await User.findOne({ where: { email, isActive: false, role: 'user' }, transaction });
            if (!user) throw new Error('Akun uji tidak ditemukan atau berubah');
            for (const model of [Transaction, Budget, SavingGoal, Wallet, Category]) {
                await model.destroy({ where: { userId: user.id }, transaction });
            }
            await user.destroy({ transaction });
        });
    },
};
