const { DataTypes, Model } = require('sequelize');
class PriceHistory extends Model {}
module.exports = (sequelize) => {
  PriceHistory.init({
    id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
    variant_id: { type: DataTypes.BIGINT, allowNull: false },
    price: { type: DataTypes.DECIMAL(10,2), allowNull: false },
    compare_at_price: { type: DataTypes.DECIMAL(10,2) },
    starts_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    ends_at: { type: DataTypes.DATE },
  }, { sequelize, tableName: 'price_history', timestamps: false });
  return PriceHistory;
};
