const jwt = require('jsonwebtoken');

module.exports = function auth(required = true) {
  return (req, res, next) => {
    const hdr = req.headers.authorization || '';
    const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : null;

    if (!token) {
      if (!required) return next();
      return res.status(401).json({ error: 'Token ausente' });
    }

    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      req.auth = { userId: payload.sub, roles: payload.roles || [] };
      next();
    } catch (e) {
      return res.status(401).json({ error: 'Token inválido/expirado' });
    }
  };
};
