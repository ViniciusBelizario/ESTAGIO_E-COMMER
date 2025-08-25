const { DataTypes, Model } = require('sequelize');
class Inventory extends Model {}
module.exports = (sequelize) => {
  Inventory.init({
    id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
    variant_id: { type: DataTypes.BIGINT, allowNull: false },
    location: { type: DataTypes.STRING(60), allowNull: false, defaultValue: 'MAIN' },
    quantity: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    reserved: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    safety_stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  }, {
    sequelize, tableName: 'inventory',
    indexes: [{ unique: true, name: 'uq_inv', fields: ['variant_id','location'] }]
  });
  return Inventory;
};
