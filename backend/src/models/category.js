const { DataTypes, Model } = require('sequelize');
class Category extends Model {}
module.exports = (sequelize) => {
  Category.init({
    id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    slug: { type: DataTypes.STRING(140), allowNull: false, unique: true },
    parent_id: { type: DataTypes.BIGINT },
  }, { sequelize, tableName: 'categories' });
  return Category;
};
