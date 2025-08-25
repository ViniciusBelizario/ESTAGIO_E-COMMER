import dotenv from "dotenv";
dotenv.config();

const JWT_COOKIE_NAME = process.env.JWT_COOKIE_NAME || "token";

// decodifica payload do JWT (sem verificar assinatura) só para mostrar nome/email no header
function decodeJwt(token) {
  try {
    const payload = token.split(".")[1];
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const pad = base64.length % 4 === 0 ? "" : "=".repeat(4 - (base64.length % 4));
    const json = Buffer.from(base64 + pad, "base64").toString("utf-8");
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export default function attachUser(req, res, next) {
  const token = req.cookies[JWT_COOKIE_NAME];
  res.locals.jwt = token || null;
  res.locals.user = null;

  if (token) {
    const payload = decodeJwt(token);
    // tente mapear campos comuns
    if (payload) {
      res.locals.user = {
        id: payload.id || payload.sub || null,
        name: payload.name || payload.nome || payload.username || null,
        email: payload.email || null,
        roles: payload.roles || payload.perfis || []
      };
    }
  }
  next();
}
