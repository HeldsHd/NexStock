
import type {
  Request,
  Response,
  NextFunction,
} from "express";
import { db } from "../db.js";

const allowedDuringPasswordReset = new Set([
  "GET /me",
  "GET /me/avatar",
  "PUT /me",
  "POST /me/senha",
  "POST /logout",
]);

export async function authentication(
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (!req.session.usuarioId) {
    res.status(401).json({
      erro: "Você precisa fazer login.",
    });
    return;
  }

  if (allowedDuringPasswordReset.has(`${req.method} ${req.path}`)) {
    next();
    return;
  }

  try {
    const result = await db.query(
      `SELECT senha_redefinicao_obrigatoria
       FROM usuarios
       WHERE id = $1`,
      [req.session.usuarioId]
    );

    if (result.rowCount === 0) {
      res.status(401).json({ erro: "Conta não encontrada." });
      return;
    }

    if (result.rows[0].senha_redefinicao_obrigatoria) {
      res.status(403).json({
        erro: "Troque sua senha nas configurações antes de continuar.",
        senhaRedefinicaoObrigatoria: true,
      });
      return;
    }

    next();
  } catch (erro) {
    console.error("Erro ao verificar a redefinição obrigatória da senha:", erro);
    res.status(500).json({ erro: "Não foi possível verificar o acesso à conta." });
  }
}
