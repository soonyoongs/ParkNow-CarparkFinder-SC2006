// controllers/CarparkDiscoveryController.js
class CarparkDiscoveryController {
  constructor(carparkService, cacheService) {
    this.carparkService = carparkService;
    this.cacheService = cacheService;
  }

  async fetchNearbyCarparks(req, res) {
    try {
      const { latitude, longitude, radius = 5000, filters = {} } = req.body;
      
      const cacheKey = `carparks_${latitude}_${longitude}_${radius}`;
      let carparks = await this.cacheService.get(cacheKey);

      if (!carparks) {
        carparks = await this.carparkService.findNearbyCarparks(
          latitude,
          longitude,
          radius
        );
        await this.cacheService.set(cacheKey, carparks, 300); // Cache for 5 minutes
      }

      // Apply filters
      const filteredCarparks = this.applyFilters(carparks, filters);
      
      res.json({
        success: true,
        carparks: filteredCarparks,
        count: filteredCarparks.length
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch carparks' });
    }
  }

  applyFilters(carparks, filters) {
    let filtered = carparks;

    if (filters.availableLots) {
      filtered = filtered.filter(carpark => carpark.availableLots > 0);
    }

    if (filters.maxRate) {
      filtered = filtered.filter(carpark => 
        Math.min(...carpark.parkingRate) <= filters.maxRate
      );
    }

    if (filters.operatingNow) {
      const now = new Date();
      filtered = filtered.filter(carpark => 
        this.isOperatingNow(carpark.operatingHours, now)
      );
    }

    return filtered;
  }

  isOperatingNow(operatingHours, currentTime) {
    // Implementation for checking operating hours
    return true; // Simplified implementation
  }

  async searchCarparks(req, res) {
    try {
      const { searchKeyword } = req.query;
      const carparks = await this.carparkService.searchCarparks(searchKeyword);
      
      res.json({
        success: true,
        carparks
      });
    } catch (error) {
      res.status(500).json({ error: 'Search failed' });
    }
  }
}

module.exports = CarparkDiscoveryController;
