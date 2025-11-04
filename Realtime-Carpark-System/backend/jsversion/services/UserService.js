// services/UserService.js
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

class UserService {
  constructor(userModel) {
    this.userModel = userModel;
  }

  async findByEmail(email) {
    try {
      return await this.userModel.findOne({
        where: { email }
      });
    } catch (error) {
      throw new Error(`Error finding user by email: ${error.message}`);
    }
  }

  async findById(userId) {
    try {
      return await this.userModel.findByPk(userId, {
        attributes: { exclude: ['hashedPassword'] }
      });
    } catch (error) {
      throw new Error(`Error finding user by ID: ${error.message}`);
    }
  }

  async createUser(userData) {
    try {
      const { name, email, password, vehicleNumber } = userData;
      
      // Check if user already exists
      const existingUser = await this.findByEmail(email);
      if (existingUser) {
        throw new Error('User with this email already exists');
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 12);

      // Create user
      const user = await this.userModel.create({
        userId: uuidv4(),
        name,
        email,
        hashedPassword,
        vehicleNumber
      });

      // Return user without password
      const { hashedPassword: _, ...userWithoutPassword } = user.toJSON();
      return userWithoutPassword;
    } catch (error) {
      throw new Error(`Error creating user: ${error.message}`);
    }
  }

  async updateUser(userId, updateData) {
    try {
      const user = await this.userModel.findByPk(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // If updating password, hash it
      if (updateData.password) {
        updateData.hashedPassword = await bcrypt.hash(updateData.password, 12);
        delete updateData.password;
      }

      await user.update(updateData);

      // Return updated user without password
      const { hashedPassword: _, ...userWithoutPassword } = user.toJSON();
      return userWithoutPassword;
    } catch (error) {
      throw new Error(`Error updating user: ${error.message}`);
    }
  }

  async validatePassword(email, password) {
    try {
      const user = await this.findByEmail(email);
      if (!user) {
        return false;
      }

      return await bcrypt.compare(password, user.hashedPassword);
    } catch (error) {
      throw new Error(`Error validating password: ${error.message}`);
    }
  }

  async getUserProfile(userId) {
    try {
      const user = await this.userModel.findByPk(userId, {
        attributes: { exclude: ['hashedPassword'] },
        include: [
          {
            association: 'parkingSessions',
            limit: 10,
            order: [['startTime', 'DESC']],
            include: ['carpark']
          }
        ]
      });

      if (!user) {
        throw new Error('User not found');
      }

      return user;
    } catch (error) {
      throw new Error(`Error getting user profile: ${error.message}`);
    }
  }

  async deleteUser(userId) {
    try {
      const user = await this.userModel.findByPk(userId);
      if (!user) {
        throw new Error('User not found');
      }

      await user.destroy();
      return { message: 'User deleted successfully' };
    } catch (error) {
      throw new Error(`Error deleting user: ${error.message}`);
    }
  }
}

module.exports = UserService;
