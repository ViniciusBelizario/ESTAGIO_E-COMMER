const { DataTypes, Model, Op } = require('sequelize');

class PaymentInstrument extends Model {}
module.exports = (sequelize) => {
  PaymentInstrument.init({
    id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
    user_id: { type: DataTypes.BIGINT, allowNull: false },

    // Apenas metadados seguros
    brand: { type: DataTypes.STRING(40) },                 // visa, mastercard...
    holder_name: { type: DataTypes.STRING(160) },
    last4: { type: DataTypes.STRING(4) },
    exp_month: { type: DataTypes.INTEGER },
    exp_year: { type: DataTypes.INTEGER },

    gateway: { type: DataTypes.STRING(80) },               // stripe, pagarme, mercado_pago...
    gateway_token: { type: DataTypes.STRING(200) },        // token/ID fornecido pelo gateway
    fingerprint: { type: DataTypes.STRING(120) },          // opcional, vindo do gateway

    billing_address_id: { type: DataTypes.BIGINT },        // FK p/ addresses (opcional)
    is_default: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    type: { type: DataTypes.ENUM('card','pix','boleto','wallet'), allowNull: false, defaultValue: 'card' }
  }, {
    sequelize,
    tableName: 'payment_instruments',
    hooks: {
      beforeCreate: async (pi) => {
        if (pi.is_default) {
          await PaymentInstrument.update(
            { is_default: false },
            { where: { user_id: pi.user_id } }
          );
        }
      },
      beforeUpdate: async (pi) => {
        if (pi.changed('is_default') && pi.is_default) {
          await PaymentInstrument.update(
            { is_default: false },
            { where: { user_id: pi.user_id, id: { [Op.ne]: pi.id } } }
          );
        }
      }
    }
  });
  return PaymentInstrument;
};
