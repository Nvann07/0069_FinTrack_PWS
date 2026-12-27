const { connect } = require('../config/database');
const { initModels } = require('./index');

let database;

// Semua repository memakai satu pool, dibuka saat pertama kali diperlukan.
function getDatabase() {
    if (!database) {
        const db = connect();
        initModels(db);
        database = db;
    }
    return database;
}

module.exports = { getDatabase };
