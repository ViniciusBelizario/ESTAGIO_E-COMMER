import { Router } from "express";
import dotenv from "dotenv";
import { apiLogin, apiRegister } from "../services/api.js";

dotenv.config();

const router = Router();
const JWT_COOKIE_NAME = process.env.JWT_COOKIE_NAME || "token";
const isProd = process.env.NODE_ENV === "production";

/** LOGIN */
router.get("/login", (req, res) => {
  const erro = req.query.erro || null;
  const ok = req.query.ok || null;
  const next = req.query.next || "/";
  res.render("login", { erro, ok, next });
});

router.post("/login", async (req, res) => {
  const { email, password, next = "/" } = req.body;
  try {
    const { token, refreshToken } = await apiLogin({ email, password });

    if (!token) {
      // Agora só cai aqui se realmente não vier access_token
      return res.redirect("/auth/login?erro=" + encodeURIComponent("Resposta do backend sem token"));
    }

    // Grava o access token (JWT) em cookie HttpOnly
    res.cookie(JWT_COOKIE_NAME, token, {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 dias
    });

    // (Opcional) guarda refresh_token também em cookie HttpOnly
    if (refreshToken) {
      res.cookie("refresh_token", refreshToken, {
        httpOnly: true,
        secure: isProd,
        sameSite: "lax",
        maxAge: 30 * 24 * 60 * 60 * 1000 // 30 dias
      });
    }

    return res.redirect(next || "/");
  } catch (err) {
    console.error("Falha login:", err?.response?.data || err.message);
    return res.redirect("/auth/login?erro=" + encodeURIComponent("Credenciais inválidas ou erro no servidor"));
  }
});

/** LOGOUT */
router.post("/logout", (req, res) => {
  res.clearCookie(JWT_COOKIE_NAME, { httpOnly: true, sameSite: "lax" });
  res.clearCookie("refresh_token", { httpOnly: true, sameSite: "lax" });
  res.redirect("/");
});

/** REGISTRO */
router.get("/register", (req, res) => {
  const erro = req.query.erro || null;
  res.render("register", { erro });
});

router.post("/register", async (req, res) => {
  const { name, email, password } = req.body;
  try {
    const { token, refreshToken } = await apiRegister({ name, email, password });

    if (token) {
      res.cookie(JWT_COOKIE_NAME, token, {
        httpOnly: true,
        secure: isProd,
        sameSite: "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000
      });
      if (refreshToken) {
        res.cookie("refresh_token", refreshToken, {
          httpOnly: true,
          secure: isProd,
          sameSite: "lax",
          maxAge: 30 * 24 * 60 * 60 * 1000
        });
      }
      return res.redirect("/");
    }

    // caso o backend não logue após registro, redireciona ao login
    return res.redirect("/auth/login?ok=" + encodeURIComponent("Cadastro realizado! Faça login para continuar."));
  } catch (err) {
    console.error("Falha registro:", err?.response?.data || err.message);
    return res.redirect("/auth/register?erro=" + encodeURIComponent("Não foi possível cadastrar."));
  }
});

export default router;
