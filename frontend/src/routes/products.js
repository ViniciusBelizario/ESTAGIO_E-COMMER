import { Router } from "express";
import requireAuth from "../middlewares/requireAuth.js";
import { apiGetProducts } from "../services/api.js";

const router = Router();

// /products -> renderiza vitrine (evita 404 direto nessa rota)
router.get("/", async (req, res) => {
  try {
    const token = res.locals.jwt;
    const produtos = await apiGetProducts(token);

    const items = (Array.isArray(produtos) ? produtos : []).map(p => ({
      id: p.id ?? p.ID ?? p.codigo ?? p._id ?? null,
      nome: p.nome ?? p.name ?? "Produto",
      descricao: p.descricao ?? p.description ?? "",
      preco: p.preco ?? p.price ?? 0,
      imagemUrl: p.imagemUrl ?? p.imageUrl ?? p.imagem ?? p.image ?? null
    }));

    res.render("home", { products: items, message: null });
  } catch {
    res.render("home", { products: [], message: "Não foi possível carregar os produtos." });
  }
});

// exemplo de rota privada
router.get("/private", requireAuth, async (req, res) => {
  try {
    const token = res.locals.jwt;
    const produtos = await apiGetProducts(token);
    res.render("home", { products: produtos, message: "Área privada" });
  } catch {
    res.render("home", { products: [], message: "Erro ao carregar área privada" });
  }
});

export default router;
