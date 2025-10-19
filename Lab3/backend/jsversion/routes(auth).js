// routes/auth.js
const express = require('express');

const authMiddleware = require('../middleware/auth');

module.exports = (authController) => {
  console.log('auth route loaded');

  const router = express.Router();
  router.post('/login', (req, res) => authController.validateCredentials(req, res));
  router.post('/register', (req, res) => authController.register(req, res));
  
  return router;
};

