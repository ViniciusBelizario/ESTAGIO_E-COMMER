import express from "express";
import path from "path";
import dotenv from "dotenv";
import morgan from "morgan";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import ejsMate from "ejs-mate";

import indexRoutes from "./routes/index.js";
import authRoutes from "./routes/auth.js";
import productsRoutes from "./routes/products.js";
import attachUser from "./middlewares/attachUser.js";

dotenv.config();

const app = express();
const __dirname = process.cwd();

// VIEW ENGINE (EJS + ejs-mate p/ layouts)
app.engine("ejs", ejsMate);
app.set("views", path.join(__dirname, "src", "views"));
app.set("view engine", "ejs");

// middlewares
app.use(helmet({ contentSecurityPolicy: false }));
app.use(morgan("dev"));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

// estáticos
app.use("/public", express.static(path.join(__dirname, "src", "public")));

// user em res.locals
app.use(attachUser);

// rotas
app.use("/", indexRoutes);
app.use("/auth", authRoutes);
app.use("/products", productsRoutes);

// 404
app.use((req, res) => {
  res.status(404).render("home", { products: [], message: "Página não encontrada." });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`✅ Frontend rodando em http://localhost:${PORT}`);
});
