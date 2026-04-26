const express = require('express');
const router = express.Router();
const { planJourney } = require('../controllers/journeyController');

router.get('/plan', planJourney);

module.exports = router;
