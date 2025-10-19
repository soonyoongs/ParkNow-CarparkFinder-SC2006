// app.js
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const sequelize = require('./config/database');

// Controllers
const AuthController = require('./controllers/AuthenticationController');
const CarparkController = require('./controllers/CarparkDiscoveryController');
const ParkingController = require('./controllers/ParkingSessionController');

// Services
const UserService = require('./services/UserService');
const CarparkService = require('./services/CarparkService');
const ParkingSessionService = require('./services/ParkingSessionService');

const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// Database synchronization
sequelize.sync()
  .then(() => console.log('Database synchronized'))
  .catch(err => console.error('Database sync error:', err));

// Initialize services
const userService = new UserService();
const carparkService = new CarparkService();
const parkingSessionService = new ParkingSessionService();

// Initialize controllers
const authController = new AuthController(userService);
const carparkController = new CarparkController(carparkService);
const parkingController = new ParkingController(parkingSessionService);

// Routes
app.use('/api/auth', require('./routes(auth).js')(authController));
app.use('/api/carpark', require('./routes(carpark).js')(carparkController));
app.use('/api/parking', require('./routes(parking).js')(parkingController));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = app;
