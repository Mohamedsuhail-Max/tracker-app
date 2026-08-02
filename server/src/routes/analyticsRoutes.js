const express = require('express');
const { getWeeklyAnalytics, getMonthlyAnalytics } = require('../controllers/analyticsController');
const { authenticate } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticate);

router.get('/weekly', getWeeklyAnalytics);
router.get('/monthly', getMonthlyAnalytics);

module.exports = router;
