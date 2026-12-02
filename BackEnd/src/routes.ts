
import { Router } from "express";

import authController from "./controllers/authController.js";
import categoriaController from "./controllers/categoriaController.js";
import produtoController from "./controllers/produtoController.js";
import estoqueController from "./controllers/estoqueController.js";

import { authentication } from "./middlewares/authentication.js";

const routes = Router();

// Autenticação
routes.post("/cadastro", authController.register);
routes.post("/login", authController.login);
routes.post("/senha/recuperar", authController.requestPasswordReset);
routes.post("/senha/redefinir-teste", authController.resetTestPassword);
routes.get("/me", authentication, authController.me);
routes.get("/me/avatar", authentication, authController.getProfileImage);
routes.put("/me", authentication, authController.updateProfile);
routes.post("/me/senha", authentication, authController.updatePassword);
routes.post("/logout", authentication, authController.logout);

// Categorias
routes.get("/categorias", authentication, categoriaController.list);
routes.post("/categorias", authentication, categoriaController.create);
routes.put("/categorias/:id", authentication, categoriaController.update);
routes.delete("/categorias/:id", authentication, categoriaController.delete);

// Produtos
routes.get("/produtos", authentication, produtoController.list);
routes.get("/produtos/:id/imagem", authentication, produtoController.getImage);
routes.get("/produtos/:id", authentication, produtoController.getById);
routes.post("/produtos", authentication, produtoController.create);
routes.put("/produtos/:id", authentication, produtoController.update);
routes.delete("/produtos/:id", authentication, produtoController.delete);

// Estoque
routes.get("/estoque", authentication, estoqueController.list);
routes.get("/estoque/movimentacoes", authentication, estoqueController.listMovements);
routes.post("/estoque/entrada", authentication, estoqueController.entrada);
routes.post("/estoque/saida", authentication, estoqueController.saida);

export default routes;
