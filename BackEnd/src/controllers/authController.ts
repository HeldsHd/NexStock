
import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { db } from "../db.js";
import { parseImageDataUrl } from "../utils/image.js";

const accountProfileQuery = `
  SELECT usuario.id, usuario.nome, usuario.email,
         CASE
           WHEN imagem.usuario_id IS NOT NULL
             THEN '/me/avatar?v=' || FLOOR(EXTRACT(EPOCH FROM imagem.updated_at) * 1000000)::BIGINT::TEXT
           ELSE NULL
         END AS "avatarUrl"
  FROM usuarios usuario
  LEFT JOIN usuario_imagens imagem ON imagem.usuario_id = usuario.id
  WHERE usuario.id = $1
`;

const authController = {
  async register(req: Request, res: Response) {
    try {
      const { nome, email, senha } = req.body ?? {};

      if (
        typeof nome !== "string" ||
        typeof email !== "string" ||
        typeof senha !== "string" ||
        !nome.trim() ||
        nome.trim().length > 120 ||
        !email.trim() ||
        email.trim().length > 160 ||
        senha.length < 12
      ) {
        res.status(400).json({
          erro: "Informe nome, e-mail válido e uma senha com pelo menos 12 caracteres.",
        });
        return;
      }

      const normalizedEmail = email.trim().toLowerCase();
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailPattern.test(normalizedEmail)) {
        res.status(400).json({ erro: "Informe um e-mail válido." });
        return;
      }

      const senhaHash = await bcrypt.hash(senha, 12);
      const resultado = await db.query(
        `INSERT INTO usuarios (nome, email, senha_hash)
         VALUES ($1, $2, $3)
         RETURNING id, nome, email`,
        [nome.trim(), normalizedEmail, senhaHash]
      );

      res.status(201).json({
        mensagem: "Usuário cadastrado com sucesso!",
        usuario: resultado.rows[0],
      });
    } catch (erro) {
      if (
        typeof erro === "object" &&
        erro !== null &&
        "code" in erro &&
        erro.code === "23505"
      ) {
        res.status(409).json({ erro: "Este e-mail já está cadastrado." });
        return;
      }

      console.error("Erro no cadastro:", erro);
      res.status(500).json({ erro: "Erro interno do servidor." });
    }
  },

  async login(req: Request, res: Response) {
    try {
      const { email, senha, lembrar } = req.body ?? {};

      if (
        typeof email !== "string" ||
        typeof senha !== "string" ||
        !email.trim() ||
        !senha
      ) {
        res.status(400).json({
          erro: "Informe seu e-mail e senha.",
        });
        return;
      }

      const resultado = await db.query(
        `SELECT id, nome, senha_hash
         FROM usuarios
         WHERE LOWER(email) = LOWER($1)
         LIMIT 1`,
        [email.trim()]
      );

      const usuario = resultado.rows[0];

      const senhaCorreta = usuario
        ? await bcrypt.compare(senha, usuario.senha_hash)
        : false;

      if (!senhaCorreta) {
        res.status(401).json({
          erro: "E-mail ou senha incorretos.",
        });
        return;
      }

      req.session.regenerate((erro) => {
        if (erro) {
          res.status(500).json({
            erro: "Erro ao iniciar sessão.",
          });
          return;
        }

        req.session.usuarioId = usuario.id;
        req.session.usuarioNome = usuario.nome;

        req.session.cookie.maxAge =
          lembrar === true
            ? 7 * 24 * 60 * 60 * 1000
            : 8 * 60 * 60 * 1000;

        req.session.save((erro) => {
          if (erro) {
            res.status(500).json({
              erro: "Erro ao salvar sessão.",
            });
            return;
          }

          res.json({
            mensagem: "Login realizado com sucesso!",
            usuario: {
              id: usuario.id,
              nome: usuario.nome,
            },
          });
        });
      });
    } catch (erro) {
      console.error("Erro no login:", erro);

      res.status(500).json({
        erro: "Erro interno do servidor.",
      });
    }
  },

  async me(req: Request, res: Response) {
    try {
      const resultado = await db.query(accountProfileQuery, [req.session.usuarioId]);

      if (resultado.rowCount === 0) {
        res.status(401).json({ erro: "Conta não encontrada." });
        return;
      }

      res.json({ usuario: resultado.rows[0] });
    } catch (erro) {
      console.error("Erro ao consultar a conta:", erro);
      res.status(500).json({ erro: "Erro ao consultar a conta." });
    }
  },

  async getProfileImage(req: Request, res: Response) {
    try {
      const result = await db.query(
        `SELECT imagem, imagem_mime
         FROM usuario_imagens
         WHERE usuario_id = $1`,
        [req.session.usuarioId]
      );

      if (result.rowCount === 0 || !Buffer.isBuffer(result.rows[0].imagem)) {
        res.status(404).json({ erro: "Foto de perfil não encontrada." });
        return;
      }

      res
        .set("Content-Type", result.rows[0].imagem_mime)
        .set("Cache-Control", "private, max-age=31536000, immutable")
        .set("X-Content-Type-Options", "nosniff")
        .send(result.rows[0].imagem);
    } catch (erro) {
      console.error("Erro ao buscar a foto da conta:", erro);
      res.status(500).json({ erro: "Erro ao buscar a foto da conta." });
    }
  },

  async updateProfile(req: Request, res: Response) {
    const nome = typeof req.body?.nome === "string" ? req.body.nome.trim() : "";
    const email = typeof req.body?.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";
    const hasAvatar = Object.prototype.hasOwnProperty.call(req.body ?? {}, "avatar");
    const avatar = hasAvatar ? parseImageDataUrl(req.body.avatar) : null;

    if (!nome || nome.length > 120 || !email || email.length > 160) {
      res.status(400).json({
        erro: "Informe nome e e-mail válidos (máximo de 120 e 160 caracteres).",
      });
      return;
    }

    if (hasAvatar && avatar === false) {
      res.status(400).json({
        erro: "Envie uma foto JPG, PNG ou WebP válida, com até 3 MB.",
      });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ erro: "Informe um e-mail válido." });
      return;
    }

    const client = await db.connect();

    try {
      await client.query("BEGIN");

      const resultado = await client.query(
        `UPDATE usuarios
         SET nome = $1, email = $2
         WHERE id = $3
         RETURNING id, nome, email`,
        [nome, email, req.session.usuarioId]
      );

      if (resultado.rowCount === 0) {
        await client.query("ROLLBACK");
        res.status(404).json({ erro: "Conta não encontrada." });
        return;
      }

      if (hasAvatar) {
        if (avatar) {
          await client.query(
            `INSERT INTO usuario_imagens (usuario_id, imagem, imagem_mime, updated_at)
             VALUES ($1, $2, $3, NOW())
             ON CONFLICT (usuario_id) DO UPDATE
             SET imagem = EXCLUDED.imagem,
                 imagem_mime = EXCLUDED.imagem_mime,
                 updated_at = NOW()`,
            [req.session.usuarioId, avatar.data, avatar.mimeType]
          );
        } else {
          await client.query(
            "DELETE FROM usuario_imagens WHERE usuario_id = $1",
            [req.session.usuarioId]
          );
        }
      }

      const accountResult = await client.query(accountProfileQuery, [req.session.usuarioId]);
      const usuario = accountResult.rows[0];
      await client.query("COMMIT");

      req.session.usuarioNome = usuario.nome;
      req.session.save((erro) => {
        if (erro) {
          console.error("Erro ao atualizar a sessão da conta:", erro);
          res.status(500).json({ erro: "Conta atualizada, mas não foi possível atualizar a sessão." });
          return;
        }

        res.json({ usuario });
      });
    } catch (erro) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Erro ao reverter a atualização da conta:", rollbackError);
      }

      if (
        typeof erro === "object" &&
        erro !== null &&
        "code" in erro &&
        erro.code === "23505"
      ) {
        res.status(409).json({ erro: "Este e-mail já está cadastrado." });
        return;
      }

      console.error("Erro ao atualizar a conta:", erro);
      res.status(500).json({ erro: "Erro ao atualizar a conta." });
    } finally {
      client.release();
    }
  },

  logout(req: Request, res: Response) {
    req.session.destroy((erro) => {
      if (erro) {
        res.status(500).json({
          erro: "Erro ao encerrar sessão.",
        });
        return;
      }

      res.clearCookie("nexstock.sid", {
        path: "/",
        sameSite: "lax",
        secure: false,
      });

      res.json({
        mensagem: "Sessão encerrada.",
      });
    });
  },
};

export default authController;
