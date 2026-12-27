
const express = require('express');
const healthRoutes = require('./health.routes');

const router = express.Router();

router.use('/health', healthRoutes);

router.use('/auth', require('./auth.routes'));

router.use('/wallets', require('./wallet.routes'));

router.use('/categories', require('./category.routes'));

router.use('/transactions', require('./transaction.routes'));

router.use('/budgets', require('./budget.routes'));
router.use('/saving-goals', require('./saving-goal.routes'));

const { dashboard, reports } = require('./report.routes');
router.use('/dashboard', dashboard);
router.use('/reports', reports);
router.use('/chat', require('./chat.routes'));

router.use('/admin/users', require('./admin.routes'));

module.exports = router;
