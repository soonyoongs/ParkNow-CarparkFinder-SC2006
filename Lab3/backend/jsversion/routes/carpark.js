// routes/carpark.js
const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');

module.exports = (carparkController) => {
  router.get('/search', authMiddleware, (req, res) => 
    carparkController.searchCarparks(req, res)
  );
  
  router.post('/nearby', authMiddleware, (req, res) => 
    carparkController.fetchNearbyCarparks(req, res)
  );

  return router;
};
