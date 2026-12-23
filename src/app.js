const express = require('express');
const helmet = require('helmet');
const cors = require('cors');

const routes = require('./routes');
const {
    notFound,
    errorHandler,
} = require('./middlewares/error.middleware');

const app = express();

// Middleware keamanan dan parsing request
app.use(helmet());
app.use(cors({ origin: require('./config/env').origins, credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({
    extended: true,
    limit: '100kb',
}));

// Routing utama API
app.use('/api/v1', routes);

// Penanganan endpoint yang tidak ditemukan
app.use(notFound);

// Penanganan kesalahan global
app.use(errorHandler);

module.exports = app;
