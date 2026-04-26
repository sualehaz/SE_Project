const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { getAllRoutes, getRouteById, createRoute, updateRoute, deleteRoute, getRouteStops } = require('../controllers/routesController');

router.get('/', getAllRoutes);
router.get('/:id', getRouteById);
router.get('/:id/stops', getRouteStops);
router.post('/', auth, createRoute);
router.put('/:id', auth, updateRoute);
router.delete('/:id', auth, deleteRoute);

module.exports = router;
