import { Router } from "express";
import { apiGetProducts } from "../services/api.js";

const router = Router();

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
  } catch (err) {
    console.error("Erro ao carregar produtos:", err?.response?.data || err.message);
    res.render("home", {
      products: [],
      message: "Não foi possível carregar a vitrine agora."
    });
  }
});

export default router;
