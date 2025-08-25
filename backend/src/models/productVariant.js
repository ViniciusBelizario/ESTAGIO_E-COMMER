const { DataTypes, Model } = require('sequelize');

class ProductVariant extends Model {}
module.exports = (sequelize) => {
  ProductVariant.init({
    id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
    product_id: { type: DataTypes.BIGINT, allowNull: false },
    sku: { type: DataTypes.STRING(80), allowNull: false, unique: true },
    color_id: { type: DataTypes.BIGINT },
    size_id: { type: DataTypes.BIGINT },
    barcode: { type: DataTypes.STRING(64) },
    weight_grams: { type: DataTypes.INTEGER },
    price: { type: DataTypes.DECIMAL(10,2), allowNull: false },
    compare_at_price: { type: DataTypes.DECIMAL(10,2) },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  }, {
    sequelize,
    tableName: 'product_variants',
    indexes: [
      { unique: true, name: 'uq_variant_combo', fields: ['product_id','color_id','size_id'] },
      { fields: ['product_id','is_active'], name: 'idx_variant_product_active' }
    ],
    hooks: {
      // price history
      afterCreate: async (variant) => {
        const { PriceHistory } = sequelize.models;
        await PriceHistory.create({
          variant_id: variant.id,
          price: variant.price,
          compare_at_price: variant.compare_at_price,
          starts_at: new Date(),
          ends_at: null
        });
      },
      afterUpdate: async (variant) => {
        const { PriceHistory } = sequelize.models;
        if (variant.changed('price') || variant.changed('compare_at_price')) {
          await PriceHistory.update({ ends_at: new Date() }, { where: { variant_id: variant.id, ends_at: null } });
          await PriceHistory.create({
            variant_id: variant.id,
            price: variant.price,
            compare_at_price: variant.compare_at_price,
            starts_at: new Date(),
            ends_at: null
          });
        }
      }
    }
  });
  return ProductVariant;
};
