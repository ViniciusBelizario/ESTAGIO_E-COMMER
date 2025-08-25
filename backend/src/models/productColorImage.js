const { DataTypes, Model, Op } = require('sequelize');
class ProductColorImage extends Model {}
module.exports = (sequelize) => {
  ProductColorImage.init({
    id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
    product_id: { type: DataTypes.BIGINT, allowNull: false },
    color_id: { type: DataTypes.BIGINT, allowNull: false },
    url: { type: DataTypes.STRING(500), allowNull: false },
    alt_text: { type: DataTypes.STRING(200) },
    sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    is_primary: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  }, {
    sequelize, tableName: 'product_color_images',
    hooks: {
      beforeCreate: async (img) => {
        const { ProductVariant } = sequelize.models;
        const count = await ProductVariant.count({ where: { product_id: img.product_id, color_id: img.color_id } });
        if (!count) throw new Error('A cor informada não existe em nenhuma variante deste produto.');
        if (img.is_primary) {
          await ProductColorImage.update({ is_primary: false }, { where: { product_id: img.product_id, color_id: img.color_id } });
        }
      },
      beforeUpdate: async (img) => {
        const { ProductVariant } = sequelize.models;
        if (img.changed('product_id') || img.changed('color_id')) {
          const count = await ProductVariant.count({ where: { product_id: img.product_id, color_id: img.color_id } });
          if (!count) throw new Error('A cor informada não existe em nenhuma variante deste produto.');
        }
        if (img.changed('is_primary') && img.is_primary) {
          await ProductColorImage.update({ is_primary: false }, { where: { product_id: img.product_id, color_id: img.color_id, id: { [Op.ne]: img.id } } });
        }
      }
    }
  });
  return ProductColorImage;
};
