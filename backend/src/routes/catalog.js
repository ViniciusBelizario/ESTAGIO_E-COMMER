const express = require('express');
const { Op, fn, col, literal } = require('sequelize');
const router = express.Router();

const {
  Brand, Category, Color, Size,
  Product, ProductVariant, ProductImage, ProductColorImage, ProductAttribute,
  Inventory, PriceHistory
} = require('../models');

// util de paginação
function parsePage(input, def = 1) {
  const n = parseInt(input, 10);
  return Number.isFinite(n) && n > 0 ? n : def;
}
function parseLimit(input, def = 12, max = 60) {
  const n = parseInt(input, 10);
  if (!Number.isFinite(n) || n <= 0) return def;
  return Math.min(n, max);
}

/**
 * GET /brands
 */
router.get('/brands', async (req, res, next) => {
  try {
    const rows = await Brand.findAll({ order: [['name', 'ASC']] });
    res.json(rows);
  } catch (e) { next(e); }
});

/**
 * GET /categories
 * ?parentId= (opcional) — sem passar, retorna todas
 */
router.get('/categories', async (req, res, next) => {
  try {
    const where = {};
    if (req.query.parentId) where.parent_id = req.query.parentId;
    const rows = await Category.findAll({ where, order: [['name', 'ASC']] });
    res.json(rows);
  } catch (e) { next(e); }
});

/**
 * GET /colors
 */
router.get('/colors', async (_req, res, next) => {
  try {
    const rows = await Color.findAll({ order: [['name', 'ASC']] });
    res.json(rows);
  } catch (e) { next(e); }
});

/**
 * GET /sizes
 */
router.get('/sizes', async (_req, res, next) => {
  try {
    const rows = await Size.findAll({ order: [['sort_order', 'ASC']] });
    res.json(rows);
  } catch (e) { next(e); }
});

/**
 * GET /products
 * Filtros:
 *  - q (busca em name/description)
 *  - categoryId | categorySlug
 *  - brandId | brandSlug
 *  - colorId, sizeId
 *  - minPrice, maxPrice
 *  - onlyActive (default true)
 *  - sort: recent|price_asc|price_desc|name_asc|name_desc (default recent)
 *  - page, limit
 */
router.get('/products', async (req, res, next) => {
  try {
    const {
      q, categoryId, categorySlug, brandId, brandSlug, colorId, sizeId,
      minPrice, maxPrice, sort = 'recent', onlyActive = 'true',
      page: p, limit: l
    } = req.query;

    const page = parsePage(p, 1);
    const limit = parseLimit(l, 12);
    const offset = (page - 1) * limit;

    const where = {};
    if (onlyActive === 'true') where.status = 'active';
    if (q) {
      where[Op.or] = [
        { name: { [Op.like]: `%${q}%` } },
        { description: { [Op.like]: `%${q}%` } },
      ];
    }
    if (categoryId) where.category_id = categoryId;
    if (brandId) where.brand_id = brandId;

    // se vier slug em vez de id
    if (categorySlug) {
      const cat = await Category.findOne({ where: { slug: categorySlug } });
      if (cat) where.category_id = cat.id; else return res.json({ items: [], page, total: 0, pages: 0 });
    }
    if (brandSlug) {
      const br = await Brand.findOne({ where: { slug: brandSlug } });
      if (br) where.brand_id = br.id; else return res.json({ items: [], page, total: 0, pages: 0 });
    }

    const varWhere = {};
    if (colorId) varWhere.color_id = colorId;
    if (sizeId) varWhere.size_id = sizeId;
    if (minPrice) varWhere.price = { ...(varWhere.price || {}), [Op.gte]: Number(minPrice) };
    if (maxPrice) varWhere.price = { ...(varWhere.price || {}), [Op.lte]: Number(maxPrice) };

    // agregação de menor preço por produto (minPrice) com group
    const attributes = {
      include: [[fn('MIN', col('variants.price')), 'min_price']]
    };

    // ordenação
    let order = [['createdAt', 'DESC']];
    if (sort === 'price_asc') order = [[literal('min_price'), 'ASC']];
    if (sort === 'price_desc') order = [[literal('min_price'), 'DESC']];
    if (sort === 'name_asc') order = [['name', 'ASC']];
    if (sort === 'name_desc') order = [['name', 'DESC']];

    const { rows, count } = await Product.findAndCountAll({
      where,
      attributes,
      include: [
        {
          model: ProductVariant,
          as: 'variants',
          required: false,
          where: Object.keys(varWhere).length ? varWhere : undefined,
          attributes: []
        },
        { model: Brand, attributes: ['id', 'name', 'slug'] },
        { model: Category, attributes: ['id', 'name', 'slug'] },
        { model: ProductImage, attributes: ['id', 'url', 'is_primary', 'sort_order'], separate: true, limit: 1, order: [['is_primary', 'DESC'], ['sort_order', 'ASC']] }
      ],
      distinct: true,
      group: ['Product.id'],
      order,
      limit,
      offset,
      subQuery: false
    });

    // quando usa group + count, o count pode vir como array; normaliza:
    const total = Array.isArray(count) ? count.length : count;
    const pages = Math.ceil(total / limit);

    res.json({
      page, total, pages,
      items: rows
    });
  } catch (e) { next(e); }
});

/**
 * GET /products/:slug
 * Detalhes do produto + variantes + preço histórico (opcional)
 */
router.get('/products/:slug', async (req, res, next) => {
  try {
    const prod = await Product.findOne({
      where: { slug: req.params.slug },
      include: [
        { model: Brand, attributes: ['id','name','slug'] },
        { model: Category, attributes: ['id','name','slug'] },
        { model: ProductAttribute, attributes: ['id','attr_key','attr_value'] },
        {
          model: ProductVariant,
          attributes: ['id','sku','price','compare_at_price','is_active','color_id','size_id'],
          include: [
            { model: Color, attributes: ['id','name','hex'] },
            { model: Size, attributes: ['id','code','sort_order'] },
            { model: Inventory, attributes: ['quantity','reserved','safety_stock'] },
          ],
          separate: true,
          order: [['id','ASC']]
        },
        {
          model: ProductImage,
          attributes: ['id','url','is_primary','sort_order'],
          separate: true,
          order: [['is_primary','DESC'],['sort_order','ASC']]
        }
      ]
    });
    if (!prod) return res.status(404).json({ error: 'Produto não encontrado' });

    res.json(prod);
  } catch (e) { next(e); }
});

/**
 * GET /products/:productId/variants
 */
router.get('/products/:productId/variants', async (req, res, next) => {
  try {
    const variants = await ProductVariant.findAll({
      where: { product_id: req.params.productId, is_active: true },
      include: [
        { model: Color, attributes: ['id','name','hex'] },
        { model: Size, attributes: ['id','code','sort_order'] },
        { model: Inventory, attributes: ['quantity','reserved','safety_stock'] },
      ],
      order: [['id','ASC']]
    });
    res.json(variants);
  } catch (e) { next(e); }
});

/**
 * GET /products/:productId/gallery
 * ?colorId= (opcional)
 * - Se colorId: retorna imagens da cor (com capa no topo) + fallback das genéricas.
 * - Se não: retorna apenas genéricas (com capa no topo).
 */
router.get('/products/:productId/gallery', async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { colorId } = req.query;

    let result = [];
    if (colorId) {
      const colorImgs = await ProductColorImage.findAll({
        where: { product_id: productId, color_id: colorId },
        order: [['is_primary','DESC'], ['sort_order','ASC']]
      });
      const generic = await ProductImage.findAll({
        where: { product_id: productId },
        order: [['is_primary','DESC'], ['sort_order','ASC']]
      });
      // marca prioridade: cor primeiro
      result = [
        ...colorImgs.map(i => ({ ...i.toJSON(), scope: 'color' })),
        ...generic.map(i => ({ ...i.toJSON(), scope: 'generic' })),
      ];
    } else {
      const generic = await ProductImage.findAll({
        where: { product_id: productId },
        order: [['is_primary','DESC'], ['sort_order','ASC']]
      });
      result = generic.map(i => ({ ...i.toJSON(), scope: 'generic' }));
    }

    res.json(result);
  } catch (e) { next(e); }
});

module.exports = router;
