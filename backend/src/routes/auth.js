// backend/src/routes/auth.js
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const router = express.Router();

// Carrega modelos a partir do index central
const db = require('../models');
const { User, Role, UserRole } = db;
const RefreshToken = db.RefreshToken;

// Middleware de autenticação para /auth/me
const auth = require('../middlewares/auth');

// ------------------------- Helpers -------------------------

function parseDuration(str) {
  // '15m','7d','1h' -> ms
  const m = /^(\d+)([smhd])$/.exec(String(str || ''));
  if (!m) return 7 * 24 * 60 * 60 * 1000; // 7d padrão
  const n = Number(m[1]);
  const mult = { s: 1000, m: 60000, h: 3600000, d: 86400000 }[m[2]];
  return n * mult;
}

function signAccessToken(user, roles) {
  const secret = process.env.JWT_SECRET || 'dev_secret_change_me';
  const expiresIn = process.env.JWT_EXPIRES_IN || '15m';
  return jwt.sign(
    { roles },
    secret,
    { subject: String(user.id), expiresIn }
  );
}

async function mintRefreshToken(user, req) {
  if (!RefreshToken || typeof RefreshToken.generateTokenString !== 'function') {
    throw new Error('RefreshToken model não inicializado (confira models/index.js)');
  }
  const token = RefreshToken.generateTokenString();
  const delta = parseDuration(process.env.REFRESH_TOKEN_EXPIRES_IN || '7d');
  const expires = new Date(Date.now() + delta);

  const ipHeader =
    (req.headers['x-forwarded-for'] && String(req.headers['x-forwarded-for']).split(',')[0].trim()) ||
    req.ip ||
    req.connection?.remoteAddress ||
    '';

  await RefreshToken.create({
    user_id: user.id,
    token,
    user_agent: (req.headers['user-agent'] || '').slice(0, 300),
    ip: ipHeader.slice(0, 45),
    revoked: false,
    expires_at: expires
  });

  return token;
}

// ------------------------- Rotas -------------------------

/**
 * POST /api/auth/register
 * body: { name, email, password }
 */
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'name, email e password são obrigatórios' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'password deve ter pelo menos 6 caracteres' });
    }

    const normEmail = String(email).trim().toLowerCase();
    const exists = await User.findOne({ where: { email: normEmail } });
    if (exists) return res.status(409).json({ error: 'E-mail já cadastrado' });

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: String(name).trim(),
      email: normEmail,
      password_hash: hash,
      is_active: true,
      is_superuser: false
    });

    // garante papel 'customer'
    let role = await Role.findOne({ where: { code: 'customer' } });
    if (!role) role = await Role.create({ code: 'customer', name: 'Cliente' });
    await UserRole.create({ user_id: user.id, role_id: role.id });

    const roles = ['customer'];
    const access_token = signAccessToken(user, roles);
    const refresh_token = await mintRefreshToken(user, req);

    return res.status(201).json({
      user: { id: user.id, name: user.name, email: user.email, roles },
      access_token,
      refresh_token
    });
  } catch (e) {
    next(e);
  }
});

/**
 * POST /api/auth/login
 * body: { email, password }
 */
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'email e password são obrigatórios' });
    }

    const normEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ where: { email: normEmail, is_active: true } });
    if (!user) return res.status(401).json({ error: 'Credenciais inválidas' });

    const ok = await bcrypt.compare(String(password), user.password_hash);
    if (!ok) return res.status(401).json({ error: 'Credenciais inválidas' });

    const roles = (await user.getRoles()).map(r => r.code);
    const access_token = signAccessToken(user, roles);
    const refresh_token = await mintRefreshToken(user, req);

    return res.json({
      user: { id: user.id, name: user.name, email: user.email, roles },
      access_token,
      refresh_token
    });
  } catch (e) {
    next(e);
  }
});

/**
 * POST /api/auth/refresh
 * body: { refresh_token }
 */
router.post('/refresh', async (req, res, next) => {
  try {
    const { refresh_token } = req.body || {};
    if (!refresh_token) return res.status(400).json({ error: 'refresh_token é obrigatório' });

    const row = await RefreshToken.findOne({
      where: {
        token: refresh_token,
        revoked: false
      }
    });

    if (!row || new Date(row.expires_at) <= new Date()) {
      return res.status(401).json({ error: 'Refresh token inválido/expirado' });
    }

    const user = await User.findByPk(row.user_id);
    if (!user || !user.is_active) {
      return res.status(401).json({ error: 'Usuário inativo' });
    }

    // rotate: revoga o token atual e emite um novo
    row.revoked = true;
    await row.save();

    const roles = (await user.getRoles()).map(r => r.code);
    const access_token = signAccessToken(user, roles);
    const new_refresh = await mintRefreshToken(user, req);

    return res.json({ access_token, refresh_token: new_refresh });
  } catch (e) {
    next(e);
  }
});

/**
 * POST /api/auth/logout
 * body: { refresh_token }
 * Revoga o refresh informado.
 */
router.post('/logout', async (req, res, next) => {
  try {
    const { refresh_token } = req.body || {};
    if (!refresh_token) return res.status(400).json({ error: 'refresh_token é obrigatório' });

    const row = await RefreshToken.findOne({ where: { token: refresh_token } });
    if (row && !row.revoked) {
      row.revoked = true;
      await row.save();
    }
    return res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

/**
 * GET /api/auth/me
 * Header: Authorization: Bearer <access_token>
 */
router.get('/me', auth(true), async (req, res, next) => {
  try {
    const user = await User.findByPk(req.auth.userId, {
      attributes: ['id', 'name', 'email', 'is_active', 'is_superuser', 'createdAt']
    });
    if (!user) return res.status(404).json({ error: 'Usuário não encontrado' });
    const roles = (await user.getRoles()).map(r => r.code);
    return res.json({ ...user.toJSON(), roles });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
