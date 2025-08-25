const { DataTypes, Model } = require('sequelize');
class Brand extends Model {}
module.exports = (sequelize) => {
  Brand.init({
    id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(120), allowNull: false, unique: true },
    slug: { type: DataTypes.STRING(140), allowNull: false, unique: true },
  }, { sequelize, tableName: 'brands' });
  return Brand;
};
