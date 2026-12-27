const express = require('express');
const helmet = require('helmet');
const cors = require('cors');

const config = require('./config/env');
if (config.nodeEnv === 'production') require('./config/production').checkProduction();
const routes = require('./routes');
const {
    notFound,
    errorHandler,
} = require('./middlewares/error.middleware');

const app = express();
if (config.vercel) app.set('trust proxy', 1);

// Middleware keamanan dan parsing request
app.use(helmet());
app.use(cors({ origin: config.origins, credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({
    extended: true,
    limit: '100kb',
}));

require('./docs/swagger').mountDocs(app, config.vercel);
app.get('/', require('./docs/home'));

// Routing utama API
app.use('/api/v1', routes);

// Penanganan endpoint yang tidak ditemukan
app.use(notFound);

// Penanganan kesalahan global
app.use(errorHandler);

module.exports = app;
