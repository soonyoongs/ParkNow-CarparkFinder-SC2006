// services/ParkingSessionService.js
class ParkingSessionService {
  constructor(parkingSessionModel, parkingFeeModel) {
    this.parkingSessionModel = parkingSessionModel;
    this.parkingFeeModel = parkingFeeModel;
  }

  async createSession(sessionData) {
    return await this.parkingSessionModel.create(sessionData);
  }

  async findActiveSession(userId) {
    return await this.parkingSessionModel.findOne({
      where: {
        userId,
        status: 'active'
      },
      include: ['carpark']
    });
  }

  async endSession(sessionId, userId) {
    const session = await this.parkingSessionModel.findOne({
      where: {
        sessionId,
        userId,
        status: 'active'
      }
    });

    if (!session) {
      throw new Error('Session not found or already ended');
    }

    session.endTime = new Date();
    session.status = 'completed';
    await session.save();

    return session;
  }

  async calculateParkingFee(session) {
    const duration = this.calculateParkingDuration(session);
    const hourlyRate = await this.getHourlyRate(session.carparkId);
    
    const totalFee = Math.ceil(duration / 60) * hourlyRate; // Charge per hour

    const feeRecord = await this.parkingFeeModel.create({
      sessionId: session.sessionId,
      totalFee,
      calculatedAt: new Date()
    });

    return feeRecord;
  }

  calculateParkingDuration(session) {
    const endTime = session.endTime || new Date();
    return Math.floor((endTime - session.startTime) / (1000 * 60)); // Duration in minutes
  }

  async getHourlyRate(carparkId) {
    // Implementation to get hourly rate from carpark
    return 2.0; // Default rate
  }

  async generateReceipt(session, fee) {
    return {
      receiptId: `RCP-${session.sessionId}`,
      sessionId: session.sessionId,
      startTime: session.startTime,
      endTime: session.endTime,
      duration: this.calculateParkingDuration(session),
      totalFee: fee.totalFee,
      generatedAt: new Date()
    };
  }
}

module.exports = ParkingSessionService;
