const { DataTypes, Model } = require('sequelize');
class Color extends Model {}
module.exports = (sequelize) => {
  Color.init({
    id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(60), allowNull: false, unique: true },
    hex: { type: DataTypes.STRING(7) },
  }, { sequelize, tableName: 'colors' });
  return Color;
};
