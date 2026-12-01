import type { Request, Response } from "express";
import { db } from "../db.js";

const categoriaController = {
  async list(req: Request, res: Response) {
    try {
      const resultado = await db.query(
        "SELECT id, nome FROM categorias WHERE usuario_id = $1 ORDER BY nome ASC",
        [req.session.usuarioId]
      );

      res.json(resultado.rows);
    } catch (erro) {
      console.error(erro);
      res.status(500).json({ erro: "Erro ao listar categorias." });
    }
  },

  async create(req: Request, res: Response) {
    const nome =
      typeof req.body?.nome === "string" ? req.body.nome.trim() : "";

    if (!nome || nome.length > 80) {
      res.status(400).json({ erro: "Informe uma categoria com até 80 caracteres." });
      return;
    }

    try {
      const resultado = await db.query(
        `INSERT INTO categorias (usuario_id, nome)
         VALUES ($1, $2)
         RETURNING id, nome`,
        [req.session.usuarioId, nome]
      );

      res.status(201).json(resultado.rows[0]);
    } catch (erro) {
      if (
        typeof erro === "object" &&
        erro !== null &&
        "code" in erro &&
        erro.code === "23505"
      ) {
        res.status(409).json({ erro: "Essa categoria já existe." });
        return;
      }

      console.error(erro);
      res.status(500).json({ erro: "Erro ao criar categoria." });
    }
  },

  async update(req: Request, res: Response) {
    const id = Number(req.params.id);
    const nome =
      typeof req.body?.nome === "string" ? req.body.nome.trim() : "";

    if (!Number.isSafeInteger(id) || id <= 0) {
      res.status(400).json({ erro: "Categoria inválida." });
      return;
    }

    if (!nome || nome.length > 80) {
      res.status(400).json({ erro: "Informe uma categoria com até 80 caracteres." });
      return;
    }

    try {
      const anterior = await db.query(
        "SELECT nome FROM categorias WHERE id = $1 AND usuario_id = $2",
        [id, req.session.usuarioId]
      );

      if (anterior.rowCount === 0) {
        res.status(404).json({ erro: "Categoria não encontrada." });
        return;
      }

      const resultado = await db.query(
        `WITH categoria_atualizada AS (
           UPDATE categorias
           SET nome = $1
           WHERE id = $2 AND usuario_id = $3
           RETURNING id, nome
         )
         SELECT id, nome FROM categoria_atualizada`,
        [nome, id, req.session.usuarioId]
      );

      await db.query(
        "UPDATE produtos SET categoria = $1 WHERE LOWER(categoria) = LOWER($2) AND usuario_id = $3",
        [nome, anterior.rows[0].nome, req.session.usuarioId]
      );

      res.json(resultado.rows[0]);
    } catch (erro) {
      if (
        typeof erro === "object" &&
        erro !== null &&
        "code" in erro &&
        erro.code === "23505"
      ) {
        res.status(409).json({ erro: "Essa categoria já existe." });
        return;
      }

      console.error(erro);
      res.status(500).json({ erro: "Erro ao atualizar categoria." });
    }
  },

  async delete(req: Request, res: Response) {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      res.status(400).json({ erro: "Categoria inválida." });
      return;
    }

    try {
      const categoria = await db.query(
        "SELECT nome FROM categorias WHERE id = $1 AND usuario_id = $2",
        [id, req.session.usuarioId]
      );

      if (categoria.rowCount === 0) {
        res.status(404).json({ erro: "Categoria não encontrada." });
        return;
      }

      await db.query(
        "UPDATE produtos SET categoria = NULL WHERE LOWER(categoria) = LOWER($1) AND usuario_id = $2",
        [categoria.rows[0].nome, req.session.usuarioId]
      );

      await db.query(
        "DELETE FROM categorias WHERE id = $1 AND usuario_id = $2",
        [id, req.session.usuarioId]
      );

      res.json({ mensagem: "Categoria excluída com sucesso." });
    } catch (erro) {
      console.error(erro);
      res.status(500).json({ erro: "Erro ao excluir categoria." });
    }
  },
};

export default categoriaController;
