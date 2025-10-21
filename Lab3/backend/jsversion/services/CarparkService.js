// services/CarparkService.js
class CarparkService {
  constructor(carparkModel, parkingLotModel) {
    this.carparkModel = carparkModel;
    this.parkingLotModel = parkingLotModel;
  }

  async findNearbyCarparks(latitude, longitude, radius) {
    const query = `
      SELECT *,
        ST_Distance(
          location,
          ST_MakePoint($1, $2)::geography
        ) as distance
      FROM "Carparks"
      WHERE ST_DWithin(
        location,
        ST_MakePoint($1, $2)::geography,
        $3
      )
      AND "availableLots" > 0
      ORDER BY distance
      LIMIT 50
    `;

    const result = await this.carparkModel.sequelize.query(query, {
      bind: [longitude, latitude, radius],
      type: this.carparkModel.sequelize.QueryTypes.SELECT,
      model: this.carparkModel
    });

    return result;
  }

  async searchCarparks(searchKeyword) {
    return await this.carparkModel.findAll({
      where: {
        name: {
          [this.carparkModel.sequelize.Op.iLike]: `%${searchKeyword}%`
        }
      },
      limit: 20
    });
  }

  async refreshCarparkAvailability(carparkId) {
    const availableLots = await this.parkingLotModel.count({
      where: {
        carparkId,
        availability: true
      }
    });

    await this.carparkModel.update(
      { availableLots, lastUpdated: new Date() },
      { where: { carparkId } }
    );

    return availableLots;
  }
}

module.exports = CarparkService;
