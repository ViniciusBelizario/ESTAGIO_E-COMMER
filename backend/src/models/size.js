const { DataTypes, Model } = require('sequelize');
class Size extends Model {}
module.exports = (sequelize) => {
  Size.init({
    id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
    code: { type: DataTypes.STRING(20), allowNull: false, unique: true },
    sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  }, { sequelize, tableName: 'sizes' });
  return Size;
};
