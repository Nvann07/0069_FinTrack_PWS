// Riwayat migration hanya dikelola pemilik tabel melalui Sequelize CLI.
module.exports = {
    up: ({ sequelize }) => sequelize.query('ALTER TABLE "SequelizeMeta" ENABLE ROW LEVEL SECURITY'),
    down: ({ sequelize }) => sequelize.query('ALTER TABLE "SequelizeMeta" DISABLE ROW LEVEL SECURITY'),
};
