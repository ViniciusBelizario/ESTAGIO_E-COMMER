const { DataTypes, Model } = require('sequelize');
class Product extends Model {}
module.exports = (sequelize) => {
  Product.init({
    id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(200), allowNull: false },
    slug: { type: DataTypes.STRING(220), allowNull: false, unique: true },
    brand_id: { type: DataTypes.BIGINT, allowNull: false },
    category_id: { type: DataTypes.BIGINT, allowNull: false },
    description: { type: DataTypes.TEXT },
    status: { type: DataTypes.ENUM('draft','active','archived'), allowNull: false, defaultValue: 'active' },
  }, { sequelize, tableName: 'products' });
  return Product;
};
