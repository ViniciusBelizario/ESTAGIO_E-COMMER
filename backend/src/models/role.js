const { DataTypes, Model } = require('sequelize');
class Role extends Model {}
module.exports = (sequelize) => {
  Role.init({
    id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
    code: { type: DataTypes.STRING(50), allowNull: false, unique: true },
    name: { type: DataTypes.STRING(80), allowNull: false },
  }, { sequelize, tableName: 'roles' });
  return Role;
};
