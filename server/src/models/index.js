const { DataTypes: T } = require('sequelize');

// Migration menjadi sumber skema, termasuk foreign key gabungan dan trigger.
function initModels(db) {
    const required = type => ({ type, allowNull: false });
    const money = () => required(T.DECIMAL(19, 2));
    const name = () => ({ ...required(T.STRING(100)), validate: { notEmpty: true } });
    const owned = () => ({ userId: required(T.UUID) });
    const define = (model, tableName, fields, options = {}) => db.define(model, {
        id: { ...required(T.UUID), primaryKey: true, defaultValue: T.UUIDV4 },
        ...fields,
    }, { tableName, underscored: true, ...options });

    const User = define('User', 'users', {
        name: name(),
        email: { ...required(T.STRING(254)), validate: { isEmail: true } },
        passwordHash: required(T.STRING(255)),
        role: { ...required(T.STRING(10)), defaultValue: 'user' },
        isActive: { ...required(T.BOOLEAN), defaultValue: true },
    }, { defaultScope: { attributes: { exclude: ['passwordHash'] } } });

    const RefreshToken = define('RefreshToken', 'refresh_tokens', {
        ...owned(), tokenHash: required(T.STRING(255)),
        expiresAt: required(T.DATE), revokedAt: T.DATE,
    }, { defaultScope: { attributes: { exclude: ['tokenHash'] } } });

    const Wallet = define('Wallet', 'wallets', {
        ...owned(), name: name(), type: required(T.STRING(10)),
        balance: { ...money(), defaultValue: '0.00' },
    });
    const Category = define('Category', 'categories', {
        ...owned(), name: name(), type: required(T.STRING(10)),
    });
    const Transaction = define('Transaction', 'transactions', {
        ...owned(), walletId: required(T.UUID), categoryId: required(T.UUID),
        categoryType: T.STRING(10), // Diisi trigger sebelum INSERT atau UPDATE.
        amount: money(), transactionDate: required(T.DATEONLY), description: T.STRING(500),
    });
    const Budget = define('Budget', 'budgets', {
        ...owned(), categoryId: required(T.UUID),
        categoryType: { ...required(T.STRING(10)), defaultValue: 'expense' },
        period: required(T.DATEONLY), amount: money(),
    });
    const SavingGoal = define('SavingGoal', 'saving_goals', {
        ...owned(), name: name(), targetAmount: money(),
        savedAmount: { ...money(), defaultValue: '0.00' }, deadline: required(T.DATEONLY),
    });

    function relate(parent, child, foreignKey) {
        parent.hasMany(child, { foreignKey });
        child.belongsTo(parent, { foreignKey });
    }
    for (const model of [RefreshToken, Wallet, Category, Transaction, Budget, SavingGoal]) {
        relate(User, model, 'userId');
    }
    relate(Wallet, Transaction, 'walletId');
    relate(Category, Transaction, 'categoryId');
    relate(Category, Budget, 'categoryId');

    return { User, RefreshToken, Wallet, Category, Transaction, Budget, SavingGoal };
}

module.exports = { initModels };
