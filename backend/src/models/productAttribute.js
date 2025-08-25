const { DataTypes, Model } = require('sequelize');
class ProductAttribute extends Model {}
module.exports = (sequelize) => {
  ProductAttribute.init({
    id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
    product_id: { type: DataTypes.BIGINT, allowNull: false },
    attr_key: { type: DataTypes.STRING(60), allowNull: false },
    attr_value: { type: DataTypes.STRING(200) },
  }, {
    sequelize, tableName: 'product_attributes',
    indexes: [{ unique: true, name: 'uq_prod_attr', fields: ['product_id','attr_key'] }]
  });
  return ProductAttribute;
};
