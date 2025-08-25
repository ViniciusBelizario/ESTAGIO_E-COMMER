const { DataTypes, Model, Op } = require('sequelize');
class ProductImage extends Model {}
module.exports = (sequelize) => {
  ProductImage.init({
    id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
    product_id: { type: DataTypes.BIGINT, allowNull: false },
    url: { type: DataTypes.STRING(500), allowNull: false },
    alt_text: { type: DataTypes.STRING(200) },
    sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    is_primary: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  }, {
    sequelize, tableName: 'product_images',
    hooks: {
      beforeCreate: async (img) => {
        if (img.is_primary) {
          await ProductImage.update({ is_primary: false }, { where: { product_id: img.product_id } });
        }
      },
      beforeUpdate: async (img) => {
        if (img.changed('is_primary') && img.is_primary) {
          await ProductImage.update({ is_primary: false }, { where: { product_id: img.product_id, id: { [Op.ne]: img.id } } });
        }
      }
    }
  });
  return ProductImage;
};
