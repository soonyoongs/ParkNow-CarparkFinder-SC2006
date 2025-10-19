// routes/auth.js
const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');

module.exports = (authController) => {
  router.post('/login', (req, res) => authController.validateCredentials(req, res));
  router.post('/register', (req, res) => authController.register(req, res));
  
  return router;
};
console.log('auth route loaded');
