const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { getAllStops, getStopById, createStop, updateStop, deleteStop, findNearestStop, getStopRoutes } = require('../controllers/stopsController');

router.get('/', getAllStops);
router.get('/search', findNearestStop);
router.get('/:id', getStopById);
router.get('/:id/routes', getStopRoutes);
router.post('/', auth, createStop);
router.put('/:id', auth, updateStop);
router.delete('/:id', auth, deleteStop);

module.exports = router;
