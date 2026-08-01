const express = require('express');
const { getHabits, createHabit, updateHabit, deleteHabit, getLogs, toggleLog } = require('../controllers/habitController');
const { authenticate } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticate);

router.get('/', getHabits);
router.post('/', createHabit);
router.put('/:id', updateHabit);
router.delete('/:id', deleteHabit);

router.get('/:id/logs', getLogs);
router.post('/:id/logs', toggleLog);

module.exports = router;
