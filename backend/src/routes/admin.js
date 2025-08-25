const express = require('express');
const { Op } = require('sequelize');
const router = express.Router();

const {
  Brand, Category, Color, Size,
  Product, ProductVariant, ProductImage, ProductColorImage, ProductAttribute,
  Inventory
} = require('../models');

/**
 * Helpers
 */
async function ensureProduct(req, res, next) {
  const { id } = req.params;
  const prod = await Product.findByPk(id);
  if (!prod) return res.status(404).json({ error: 'Produto não encontrado' });
  req.product = prod;
  next();
}

/**
 * BRAND / CATEGORY / COLOR / SIZE - CRUD essencial
 */
router.post('/brands', async (req, res, next) => {
  try {
    const row = await Brand.create(req.body);
    res.status(201).json(row);
  } catch (e) { next(e); }
});
router.post('/categories', async (req, res, next) => {
  try {
    const row = await Category.create(req.body);
    res.status(201).json(row);
  } catch (e) { next(e); }
});
router.post('/colors', async (req, res, next) => {
  try {
    const row = await Color.create(req.body);
    res.status(201).json(row);
  } catch (e) { next(e); }
});
router.post('/sizes', async (req, res, next) => {
  try {
    const row = await Size.create(req.body);
    res.status(201).json(row);
  } catch (e) { next(e); }
});

/**
 * PRODUCTS
 */

// create product
router.post('/products', async (req, res, next) => {
  try {
    const prod = await Product.create(req.body);
    res.status(201).json(prod);
  } catch (e) { next(e); }
});

// update product
router.patch('/products/:id', ensureProduct, async (req, res, next) => {
  try {
    await req.product.update(req.body);
    res.json(req.product);
  } catch (e) { next(e); }
});

// add attribute
router.post('/products/:id/attributes', ensureProduct, async (req, res, next) => {
  try {
    const attr = await ProductAttribute.create({
      product_id: req.product.id,
      attr_key: req.body.attr_key,
      attr_value: req.body.attr_value
    });
    res.status(201).json(attr);
  } catch (e) { next(e); }
});

// images (generic)
router.post('/products/:id/images', ensureProduct, async (req, res, next) => {
  try {
    const img = await ProductImage.create({
      product_id: req.product.id,
      url: req.body.url,
      alt_text: req.body.alt_text || null,
      sort_order: req.body.sort_order || 0,
      is_primary: !!req.body.is_primary
    });
    res.status(201).json(img);
  } catch (e) { next(e); }
});
router.patch('/product-images/:imageId', async (req, res, next) => {
  try {
    const img = await ProductImage.findByPk(req.params.imageId);
    if (!img) return res.status(404).json({ error: 'Imagem não encontrada' });
    await img.update(req.body);
    res.json(img);
  } catch (e) { next(e); }
});
router.delete('/product-images/:imageId', async (req, res, next) => {
  try {
    const img = await ProductImage.findByPk(req.params.imageId);
    if (!img) return res.status(404).json({ error: 'Imagem não encontrada' });
    await img.destroy();
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// images (color)
router.post('/products/:id/colors/:colorId/images', ensureProduct, async (req, res, next) => {
  try {
    const img = await ProductColorImage.create({
      product_id: req.product.id,
      color_id: req.params.colorId,
      url: req.body.url,
      alt_text: req.body.alt_text || null,
      sort_order: req.body.sort_order || 0,
      is_primary: !!req.body.is_primary
    });
    res.status(201).json(img);
  } catch (e) { next(e); }
});
router.patch('/product-color-images/:imageId', async (req, res, next) => {
  try {
    const img = await ProductColorImage.findByPk(req.params.imageId);
    if (!img) return res.status(404).json({ error: 'Imagem de cor não encontrada' });
    await img.update(req.body);
    res.json(img);
  } catch (e) { next(e); }
});
router.delete('/product-color-images/:imageId', async (req, res, next) => {
  try {
    const img = await ProductColorImage.findByPk(req.params.imageId);
    if (!img) return res.status(404).json({ error: 'Imagem de cor não encontrada' });
    await img.destroy();
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// VARIANTS
router.post('/products/:id/variants', ensureProduct, async (req, res, next) => {
  try {
    const variant = await ProductVariant.create({
      product_id: req.product.id,
      sku: req.body.sku,
      color_id: req.body.color_id || null,
      size_id: req.body.size_id || null,
      barcode: req.body.barcode || null,
      weight_grams: req.body.weight_grams || null,
      price: req.body.price,
      compare_at_price: req.body.compare_at_price || null,
      is_active: req.body.is_active ?? true
    });
    // cria estoque se não existir
    await Inventory.findOrCreate({ where: { variant_id: variant.id, location: 'MAIN' }, defaults: { quantity: 0, reserved: 0, safety_stock: 0 } });
    res.status(201).json(variant);
  } catch (e) { next(e); }
});

router.patch('/variants/:id', async (req, res, next) => {
  try {
    const variant = await ProductVariant.findByPk(req.params.id);
    if (!variant) return res.status(404).json({ error: 'Variante não encontrada' });
    await variant.update(req.body); // hooks cuidam do price_history
    res.json(variant);
  } catch (e) { next(e); }
});

router.delete('/variants/:id', async (req, res, next) => {
  try {
    const variant = await ProductVariant.findByPk(req.params.id);
    if (!variant) return res.status(404).json({ error: 'Variante não encontrada' });
    await variant.destroy();
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// INVENTORY
router.patch('/inventory/:variantId', async (req, res, next) => {
  try {
    const [inv] = await Inventory.findOrCreate({
      where: { variant_id: req.params.variantId, location: 'MAIN' },
      defaults: { quantity: 0, reserved: 0, safety_stock: 0 }
    });

    const fields = {};
    if (typeof req.body.quantity === 'number') fields.quantity = req.body.quantity;
    if (typeof req.body.reserved === 'number') fields.reserved = req.body.reserved;
    if (typeof req.body.safety_stock === 'number') fields.safety_stock = req.body.safety_stock;

    await inv.update(fields);
    res.json(inv);
  } catch (e) { next(e); }
});

module.exports = router;
