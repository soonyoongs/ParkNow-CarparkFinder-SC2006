// controllers/AuthenticationController.js
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

class AuthenticationController {
  constructor(userService) {
    this.userService = userService;
  }

  async validateCredentials(req, res) {
    try {
      const { email, password } = req.body;
      
      const user = await this.userService.findByEmail(email);
      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const isValidPassword = await bcrypt.compare(password, user.hashedPassword);
      if (!isValidPassword) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const token = jwt.sign(
        { userId: user.userId, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.json({
        success: true,
        token,
        user: {
          userId: user.userId,
          name: user.name,
          email: user.email,
          vehicleNumber: user.vehicleNumber
        }
      });
    } catch (error) {
      res.status(500).json({ error: 'Authentication failed' });
    }
  }

  async register(req, res) {
    try {
      const { name, email, password, vehicleNumber } = req.body;
      
      const existingUser = await this.userService.findByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: 'User already exists' });
      }

      const hashedPassword = await bcrypt.hash(password, 12);
      const user = await this.userService.createUser({
        name,
        email,
        hashedPassword,
        vehicleNumber
      });

      res.status(201).json({
        success: true,
        message: 'User registered successfully'
      });
    } catch (error) {
      res.status(500).json({ error: 'Registration failed' });
    }
  }
}

module.exports = AuthenticationController;
