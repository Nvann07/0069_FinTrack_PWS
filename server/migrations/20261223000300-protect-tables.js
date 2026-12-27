// Hanya backend pemilik tabel yang mengakses data. Tidak ada policy untuk klien Data API.
const tables = ['users', 'refresh_tokens', 'wallets', 'categories', 'transactions', 'budgets', 'saving_goals'];

async function configure({ sequelize }, enabled) {
    await sequelize.transaction(async transaction => {
        for (const table of tables) {
            await sequelize.query(
                `ALTER TABLE "${table}" ${enabled ? 'ENABLE' : 'DISABLE'} ROW LEVEL SECURITY`,
                { transaction }
            );
        }
    });
}

module.exports = {
    up: db => configure(db, true),
    down: db => configure(db, false),
};
