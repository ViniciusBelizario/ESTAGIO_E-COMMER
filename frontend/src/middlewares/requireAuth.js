import dotenv from "dotenv";
dotenv.config();

const JWT_COOKIE_NAME = process.env.JWT_COOKIE_NAME || "token";

export default function requireAuth(req, res, next) {
  const token = req.cookies[JWT_COOKIE_NAME];
  if (!token) {
    return res.redirect("/auth/login?next=" + encodeURIComponent(req.originalUrl));
  }
  next();
}
