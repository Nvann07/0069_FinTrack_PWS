
const express = require('express');
const healthRoutes = require('./health.routes');

const router = express.Router();

router.use('/health', healthRoutes);

router.use('/auth', require('./auth.routes'));

router.use('/wallets', require('./wallet.routes'));

router.use('/categories', require('./category.routes'));

module.exports = router;
