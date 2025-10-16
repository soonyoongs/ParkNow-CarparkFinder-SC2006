// models/Carpark.js
const { DataTypes } = require('sequelize');

class Carpark {
  static init(sequelize) {
    return sequelize.define('Carpark', {
      carparkId: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false
      },
      location: {
        type: DataTypes.GEOMETRY('POINT'),
        allowNull: false
      },
      totalLots: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      availableLots: {
        type: DataTypes.INTEGER,
        defaultValue: 0
      },
      parkingRate: {
        type: DataTypes.JSON, // Store rates as JSON array
        allowNull: false
      },
      operatingHours: {
        type: DataTypes.STRING,
        allowNull: false
      },
      lastUpdated: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
      }
    });
  }

  static associate(models) {
    this.hasMany(models.ParkingLot, {
      foreignKey: 'carparkId',
      as: 'parkingLots'
    });
  }
}

module.exports = Carpark;