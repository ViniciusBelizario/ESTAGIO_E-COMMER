const express = require('express');
const app = express();
app.use(express.json());

const {
  sequelize,
  Brand, Category, Color, Size,
  Product, ProductVariant, Inventory,
  Role, User, UserRole
} = require('./models');

const catalogRoutes = require('./routes/catalog');
const adminRoutes = require('./routes/admin');

// 👇 novas
const authRoutes = require('./routes/auth');
const meRoutes = require('./routes/me');

const errorHandler = require('./middlewares/errors');

app.get('/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/me', meRoutes);

app.use('/api', catalogRoutes);
app.use('/api/admin', adminRoutes);

app.use(errorHandler);

async function bootstrap() {
  console.log('Conectando no MySQL...');
  await sequelize.authenticate();
  console.log('Conexão OK');

  // ⚠️ na primeira vez pode usar force:true; depois mantenha alter:true
  await sequelize.sync({ alter: true });
  console.log('Tabelas sincronizadas');

  // seeds mínimos (roles, cores, tamanhos, marca/categoria demo) — igual antes...
  await Role.bulkCreate([
    { code: 'admin', name: 'Administrador' },
    { code: 'manager', name: 'Gestor' },
    { code: 'customer', name: 'Cliente' },
  ], { ignoreDuplicates: true });

  await Size.bulkCreate([
    { code: 'PP', sort_order: 10 },
    { code: 'P',  sort_order: 20 },
    { code: 'M',  sort_order: 30 },
    { code: 'G',  sort_order: 40 },
    { code: 'GG', sort_order: 50 },
    { code: 'XG', sort_order: 60 },
  ], { ignoreDuplicates: true });

  await Color.bulkCreate([
    { name: 'Preto', hex: '#000000' },
    { name: 'Branco', hex: '#FFFFFF' },
    { name: 'Azul Marinho', hex: '#0B1F3B' },
    { name: 'Cinza', hex: '#808080' },
    { name: 'Vermelho', hex: '#FF0000' },
  ], { ignoreDuplicates: true });

  const [brand] = await Brand.findOrCreate({ where: { slug: 'marca-exemplo' }, defaults: { name: 'Marca Exemplo', slug: 'marca-exemplo' } });
  const [cat] = await Category.findOrCreate({ where: { slug: 'camisetas' }, defaults: { name: 'Camisetas', slug: 'camisetas' } });

  // produto demo (só cria se não existir)
  const [product] = await Product.findOrCreate({
    where: { slug: 'camiseta-basica-algodao' },
    defaults: {
      name: 'Camiseta Básica Algodão',
      slug: 'camiseta-basica-algodao',
      brand_id: brand.id,
      category_id: cat.id,
      description: 'Camiseta 100% algodão fio 30/1',
      status: 'active'
    }
  });

  const colorPreto = await Color.findOne({ where: { name: 'Preto' } });
  const sizeM = await Size.findOne({ where: { code: 'M' } });

  const [variant] = await ProductVariant.findOrCreate({
    where: { sku: 'SKU-CAM-ALG-PRETO-M' },
    defaults: {
      product_id: product.id,
      color_id: colorPreto?.id,
      size_id: sizeM?.id,
      price: 79.90,
      is_active: true
    }
  });

  await Inventory.findOrCreate({ where: { variant_id: variant.id, location: 'MAIN' }, defaults: { quantity: 50, reserved: 0, safety_stock: 5 } });

  // admin demo (se quiser)
  const [admin] = await User.findOrCreate({
    where: { email: 'admin@loja.com' },
    defaults: {
      name: 'Super Admin',
      email: 'admin@loja.com',
      password_hash: '$2y$10$wVgqg5H1oF5t0m6c3h0T2e0q8a2a6kqJm1pE2l6y6u9Ykz3QyJ8r6',
      is_active: true,
      is_superuser: true
    }
  });
  const roleAdmin = await Role.findOne({ where: { code: 'admin' } });
  if (roleAdmin) await UserRole.findOrCreate({ where: { user_id: admin.id, role_id: roleAdmin.id } });

  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`API on http://localhost:${PORT}`));
}

bootstrap().catch((e) => {
  console.error('Falha ao iniciar:', e);
  process.exit(1);
});
