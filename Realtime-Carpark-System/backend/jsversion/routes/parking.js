// routes/parking.js
const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');

module.exports = (parkingController) => {
  router.post('/session/start', authMiddleware, (req, res) => 
    parkingController.startParkingSession(req, res)
  );
  
  router.post('/session/:sessionId/end', authMiddleware, (req, res) => 
    parkingController.endParkingSession(req, res)
  );
  
  router.post('/session/location', authMiddleware, (req, res) => 
    parkingController.saveParkingLocation(req, res)
  );

  return router;
};
