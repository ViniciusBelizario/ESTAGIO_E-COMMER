const { sequelize } = require('../db');

// carregar models
const User = require('./user')(sequelize);
const Role = require('./role')(sequelize);
const UserRole = require('./userRole')(sequelize);
const Address = require('./address')(sequelize);

const Brand = require('./brand')(sequelize);
const Category = require('./category')(sequelize);
const Color = require('./color')(sequelize);
const Size = require('./size')(sequelize);

const Product = require('./product')(sequelize);
const ProductVariant = require('./productVariant')(sequelize);
const ProductImage = require('./productImage')(sequelize);
const ProductColorImage = require('./productColorImage')(sequelize);
const ProductAttribute = require('./productAttribute')(sequelize);

const Inventory = require('./inventory')(sequelize);
const PriceHistory = require('./priceHistory')(sequelize);

const RefreshToken = require('./refreshToken')(sequelize);
const PaymentInstrument = require('./paymentInstrument')(sequelize); 

const Log = require('./log')(sequelize);

// ASSOCIAÇÕES

// users
User.belongsToMany(Role, { through: UserRole, foreignKey: 'user_id' });
Role.belongsToMany(User, { through: UserRole, foreignKey: 'role_id' });
User.hasMany(Address, { foreignKey: 'user_id' });
Address.belongsTo(User, { foreignKey: 'user_id' });

// categorias hierárquicas
Category.hasMany(Category, { foreignKey: 'parent_id', as: 'children' });

// produto
Product.belongsTo(Brand, { foreignKey: 'brand_id' });
Product.belongsTo(Category, { foreignKey: 'category_id' });
Product.hasMany(ProductImage, { foreignKey: 'product_id' });
ProductImage.belongsTo(Product, { foreignKey: 'product_id' });

Product.hasMany(ProductColorImage, { foreignKey: 'product_id' });
ProductColorImage.belongsTo(Product, { foreignKey: 'product_id' });
ProductColorImage.belongsTo(Color, { foreignKey: 'color_id' });

Product.hasMany(ProductAttribute, { foreignKey: 'product_id' });
ProductAttribute.belongsTo(Product, { foreignKey: 'product_id' });

Product.hasMany(ProductVariant, { foreignKey: 'product_id' });
ProductVariant.belongsTo(Product, { foreignKey: 'product_id' });
ProductVariant.belongsTo(Color, { foreignKey: 'color_id' });
ProductVariant.belongsTo(Size, { foreignKey: 'size_id' });

ProductVariant.hasOne(Inventory, { foreignKey: 'variant_id' });
Inventory.belongsTo(ProductVariant, { foreignKey: 'variant_id' });

User.hasMany(RefreshToken, { foreignKey: 'user_id' });
RefreshToken.belongsTo(User, { foreignKey: 'user_id' });

// price history
PriceHistory.belongsTo(ProductVariant, { foreignKey: 'variant_id' });


module.exports = {
  sequelize,
  User, Role, UserRole, Address,
  Brand, Category, Color, Size,
  Product, ProductVariant, ProductImage, ProductColorImage, ProductAttribute,
  Inventory, PriceHistory, Log, RefreshToken,
  PaymentInstrument
};
