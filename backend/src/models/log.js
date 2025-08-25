const { DataTypes, Model } = require('sequelize');
class Log extends Model {}
module.exports = (sequelize) => {
  Log.init({
    id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
    ts: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    level: { type: DataTypes.ENUM('DEBUG','INFO','WARN','ERROR','FATAL'), allowNull: false, defaultValue: 'INFO' },
    source: { type: DataTypes.STRING(60) },
    action: { type: DataTypes.STRING(80) },
    entity_type: { type: DataTypes.STRING(60) },
    entity_id: { type: DataTypes.BIGINT },
    user_id: { type: DataTypes.BIGINT },
    request_id: { type: DataTypes.STRING(100) },
    ip: { type: DataTypes.STRING(45) },
    message: { type: DataTypes.STRING(500) },
    metadata: { type: DataTypes.JSON },
  }, { sequelize, tableName: 'logs', timestamps: false });
  return Log;
};
