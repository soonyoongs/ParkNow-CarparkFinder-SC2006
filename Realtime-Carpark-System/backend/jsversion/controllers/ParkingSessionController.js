// controllers/ParkingSessionController.js
class ParkingSessionController {
  constructor(parkingSessionService, notificationService) {
    this.parkingSessionService = parkingSessionService;
    this.notificationService = notificationService;
  }

  async startParkingSession(req, res) {
    try {
      const { userId } = req.user;
      const { carparkId, levelNumber, lotNumber } = req.body;

      const activeSession = await this.parkingSessionService.findActiveSession(userId);
      if (activeSession) {
        return res.status(400).json({ error: 'Active parking session exists' });
      }

      const session = await this.parkingSessionService.createSession({
        userId,
        carparkId,
        levelNumber,
        lotNumber
      });

      // Send confirmation
      await this.notificationService.sendSessionStartConfirmation(userId, session);

      res.json({
        success: true,
        session: {
          sessionId: session.sessionId,
          startTime: session.startTime,
          carpark: session.carpark,
          levelNumber: session.levelNumber,
          lotNumber: session.lotNumber
        }
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to start parking session' });
    }
  }

  async endParkingSession(req, res) {
    try {
      const { sessionId } = req.params;
      const { userId } = req.user;

      const session = await this.parkingSessionService.endSession(sessionId, userId);
      const fee = await this.parkingSessionService.calculateParkingFee(session);

      // Generate receipt
      const receipt = await this.parkingSessionService.generateReceipt(session, fee);

      res.json({
        success: true,
        session: {
          endTime: session.endTime,
          duration: session.calculateParkingDuration(),
          totalFee: fee.totalFee
        },
        receipt
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to end parking session' });
    }
  }

  async saveParkingLocation(req, res) {
    try {
      const { userId } = req.user;
      const { sessionId, customLocation } = req.body;

      const session = await this.parkingSessionService.saveLocation(
        sessionId, 
        userId, 
        customLocation
      );

      res.json({
        success: true,
        message: 'Parking location saved successfully',
        location: session.savedLocation
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to save parking location' });
    }
  }
}

module.exports = ParkingSessionController;
