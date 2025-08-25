const { DataTypes, Model } = require('sequelize');
const crypto = require('crypto');

class RefreshToken extends Model {
  static generateTokenString() {
    return crypto.randomBytes(48).toString('hex');
  }
}

module.exports = (sequelize) => {
  RefreshToken.init({
    id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
    user_id: { type: DataTypes.BIGINT, allowNull: false },
    token: { type: DataTypes.STRING(200), allowNull: false, unique: true },
    user_agent: { type: DataTypes.STRING(300) },
    ip: { type: DataTypes.STRING(45) },
    revoked: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    expires_at: { type: DataTypes.DATE, allowNull: false },
  }, { sequelize, tableName: 'refresh_tokens' });
  return RefreshToken;
};
