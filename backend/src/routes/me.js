const express = require('express');
const { Op } = require('sequelize');
const auth = require('../middlewares/auth');

const router = express.Router();
const {
  User, Address, PaymentInstrument
} = require('../models');

// Todas exigem access token
router.use(auth(true));

/**
 * Perfil rápido
 */
router.get('/', async (req, res, next) => {
  try {
    const user = await User.findByPk(req.auth.userId, { attributes: ['id','name','email','createdAt'] });
    res.json(user);
  } catch (e) { next(e); }
});

/**
 * ENDEREÇOS
 */
router.get('/addresses', async (req, res, next) => {
  try {
    const rows = await Address.findAll({ where: { user_id: req.auth.userId }, order: [['createdAt','DESC']] });
    res.json(rows);
  } catch (e) { next(e); }
});

router.post('/addresses', async (req, res, next) => {
  try {
    const addr = await Address.create({ ...req.body, user_id: req.auth.userId });
    res.status(201).json(addr);
  } catch (e) { next(e); }
});

router.patch('/addresses/:id', async (req, res, next) => {
  try {
    const addr = await Address.findOne({ where: { id: req.params.id, user_id: req.auth.userId } });
    if (!addr) return res.status(404).json({ error: 'Endereço não encontrado' });
    await addr.update(req.body);
    res.json(addr);
  } catch (e) { next(e); }
});

router.delete('/addresses/:id', async (req, res, next) => {
  try {
    const addr = await Address.findOne({ where: { id: req.params.id, user_id: req.auth.userId } });
    if (!addr) return res.status(404).json({ error: 'Endereço não encontrado' });
    await addr.destroy();
    res.json({ ok: true });
  } catch (e) { next(e); }
});

/**
 * PAYMENT INSTRUMENTS (cartões tokenizados/pix/boleto/wallet)
 * ATENÇÃO: não enviar PAN/CVV; apenas token do gateway + metadados.
 */
router.get('/payment-instruments', async (req, res, next) => {
  try {
    const rows = await PaymentInstrument.findAll({
      where: { user_id: req.auth.userId },
      include: [{ model: Address, as: 'billing_address', attributes: ['id','recipient','street','number','city','state','cep','country'] }],
      order: [['is_default','DESC'], ['createdAt','DESC']]
    });
    res.json(rows);
  } catch (e) { next(e); }
});

router.post('/payment-instruments', async (req, res, next) => {
  try {
    // espere receber algo como: { type:'card', brand, holder_name, last4, exp_month, exp_year, gateway, gateway_token, billing_address_id, is_default }
    const payload = { ...req.body, user_id: req.auth.userId };

    // segurança: saneia campos proibidos (não aceitamos PAN/CVV)
    delete payload.card_number;
    delete payload.cvv;

    // valida billing_address pertence ao usuario (se informado)
    if (payload.billing_address_id) {
      const ok = await Address.count({ where: { id: payload.billing_address_id, user_id: req.auth.userId } });
      if (!ok) return res.status(400).json({ error: 'billing_address_id inválido' });
    }

    const pi = await PaymentInstrument.create(payload);
    res.status(201).json(pi);
  } catch (e) { next(e); }
});

router.patch('/payment-instruments/:id', async (req, res, next) => {
  try {
    const pi = await PaymentInstrument.findOne({ where: { id: req.params.id, user_id: req.auth.userId } });
    if (!pi) return res.status(404).json({ error: 'Instrumento não encontrado' });

    const updates = { ...req.body };
    delete updates.card_number;
    delete updates.cvv;

    if (updates.billing_address_id) {
      const ok = await Address.count({ where: { id: updates.billing_address_id, user_id: req.auth.userId } });
      if (!ok) return res.status(400).json({ error: 'billing_address_id inválido' });
    }

    await pi.update(updates);
    res.json(pi);
  } catch (e) { next(e); }
});

router.delete('/payment-instruments/:id', async (req, res, next) => {
  try {
    const pi = await PaymentInstrument.findOne({ where: { id: req.params.id, user_id: req.auth.userId } });
    if (!pi) return res.status(404).json({ error: 'Instrumento não encontrado' });
    await pi.destroy();
    res.json({ ok: true });
  } catch (e) { next(e); }
});

module.exports = router;
