const { DataTypes, Model } = require('sequelize');

class User extends Model {}
module.exports = (sequelize) => {
  User.init({
    id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(160), allowNull: false },
    email: { type: DataTypes.STRING(190), allowNull: false, unique: true },
    phone: { type: DataTypes.STRING(30) },
    cpf: { type: DataTypes.STRING(11), unique: true },
    password_hash: { type: DataTypes.STRING(255), allowNull: false },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    email_verified_at: { type: DataTypes.DATE },
    is_superuser: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  }, {
    sequelize,
    tableName: 'users',
    hooks: {
      beforeCreate: (u) => { if (u.email) u.email = u.email.trim().toLowerCase(); },
      beforeUpdate: (u) => { if (u.email) u.email = u.email.trim().toLowerCase(); }
    }
  });
  return User;
};
