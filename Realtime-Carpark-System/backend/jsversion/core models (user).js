// models/User.js
const { DataTypes } = require('sequelize');

class User {
  static init(sequelize) {
    return sequelize.define('User', {
      userId: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false
      },
      email: {
        type: DataTypes.STRING,
        unique: true,
        allowNull: false
      },
      hashedPassword: {
        type: DataTypes.STRING,
        allowNull: false
      },
      vehicleNumber: {
        type: DataTypes.STRING,
        allowNull: false
      }
    });
  }

  static associate(models) {
    this.hasMany(models.ParkingSession, {
      foreignKey: 'userId',
      as: 'parkingSessions'
    });
  }
}

module.exports = User;