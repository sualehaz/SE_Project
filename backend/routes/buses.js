const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { getAllBuses, getBusById, createBus, updateBus, deleteBus, getBusLiveLocation } = require('../controllers/busesController');

router.get('/', getAllBuses);
router.get('/:id', getBusById);
router.get('/:id/live', getBusLiveLocation);
router.post('/', auth, createBus);
router.put('/:id', auth, updateBus);
router.delete('/:id', auth, deleteBus);

module.exports = router;
