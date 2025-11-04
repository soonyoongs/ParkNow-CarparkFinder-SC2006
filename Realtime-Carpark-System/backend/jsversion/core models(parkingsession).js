// models/ParkingSession.js
const { DataTypes } = require('sequelize');

class ParkingSession {
  static init(sequelize) {
    return sequelize.define('ParkingSession', {
      sessionId: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      startTime: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
      },
      endTime: {
        type: DataTypes.DATE,
        allowNull: true
      },
      levelNumber: {
        type: DataTypes.STRING,
        allowNull: false
      },
      lotNumber: {
        type: DataTypes.STRING,
        allowNull: false
      },
      status: {
        type: DataTypes.ENUM('active', 'completed', 'cancelled'),
        defaultValue: 'active'
      }
    });
  }

  static associate(models) {
    this.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'user'
    });
    this.belongsTo(models.Carpark, {
      foreignKey: 'carparkId',
      as: 'carpark'
    });
    this.hasOne(models.ParkingFee, {
      foreignKey: 'sessionId',
      as: 'parkingFee'
    });
  }
}

module.exports = ParkingSession;