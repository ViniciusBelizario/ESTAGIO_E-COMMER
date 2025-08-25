const { DataTypes, Model, Op } = require('sequelize');
class Address extends Model {}
module.exports = (sequelize) => {
  Address.init({
    id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
    user_id: { type: DataTypes.BIGINT, allowNull: false },
    label: { type: DataTypes.STRING(60) },
    recipient: { type: DataTypes.STRING(160), allowNull: false },
    phone: { type: DataTypes.STRING(30) },
    cep: { type: DataTypes.STRING(8), allowNull: false },
    street: { type: DataTypes.STRING(160), allowNull: false },
    number: { type: DataTypes.STRING(30), allowNull: false },
    complement: { type: DataTypes.STRING(120) },
    neighborhood: { type: DataTypes.STRING(120), allowNull: false },
    city: { type: DataTypes.STRING(120), allowNull: false },
    state: { type: DataTypes.STRING(2), allowNull: false },
    country: { type: DataTypes.STRING(80), allowNull: false, defaultValue: 'BR' },
    is_default_billing: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    is_default_shipping: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  }, {
    sequelize, tableName: 'addresses',
    hooks: {
      beforeCreate: async (addr) => {
        const { Address } = sequelize.models;
        if (addr.is_default_billing) {
          await Address.update({ is_default_billing: false }, { where: { user_id: addr.user_id } });
        }
        if (addr.is_default_shipping) {
          await Address.update({ is_default_shipping: false }, { where: { user_id: addr.user_id } });
        }
      },
      beforeUpdate: async (addr) => {
        const { Address } = sequelize.models;
        if (addr.changed('is_default_billing') && addr.is_default_billing) {
          await Address.update({ is_default_billing: false }, { where: { user_id: addr.user_id, id: { [Op.ne]: addr.id } } });
        }
        if (addr.changed('is_default_shipping') && addr.is_default_shipping) {
          await Address.update({ is_default_shipping: false }, { where: { user_id: addr.user_id, id: { [Op.ne]: addr.id } } });
        }
      }
    }
  });
  return Address;
};
