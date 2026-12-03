
import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import type { PoolClient } from "pg";
import { db } from "../db.js";
import { parseImageDataUrl } from "../utils/image.js";

const passwordPattern = /^[A-Za-z0-9!@#$%&*?_-]+$/;

const accountProfileQuery = `
  SELECT usuario.id, usuario.nome, usuario.email,
         usuario.senha_redefinicao_obrigatoria AS "senhaRedefinicaoObrigatoria",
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
        senha.length < 6 ||
        !passwordPattern.test(senha)
      ) {
        res.status(400).json({
          erro: "Informe nome, e-mail válido e uma senha com pelo menos 6 caracteres, usando apenas letras, números e !@#$%&*?_-.",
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

  async requestPasswordReset(req: Request, res: Response) {
    const email = typeof req.body?.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ erro: "Informe um e-mail válido." });
      return;
    }

    if (process.env.NODE_ENV !== "production") {
      res.json({
        mensagem: "Modo de teste. Informe a nova senha na próxima tela.",
        modo: "teste",
      });
      return;
    }

    res.json({
      mensagem:
        "A redefinição direta está desativada em produção. Solicite ao administrador. Em desenvolvimento local, a redefinição de teste fica disponível automaticamente.",
      modo: "admin",
    });
  },

  async resetTestPassword(req: Request, res: Response) {
    if (process.env.NODE_ENV === "production") {
      res.status(404).json({ erro: "Recurso indisponível." });
      return;
    }

    const email = typeof req.body?.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";
    const novaSenha = req.body?.novaSenha;

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof novaSenha !== "string" ||
      novaSenha.length < 6 ||
      !passwordPattern.test(novaSenha)
    ) {
      res.status(400).json({
        erro: "Informe um e-mail válido e uma nova senha com pelo menos 6 caracteres, usando apenas letras, números e !@#$%&*?_-.",
      });
      return;
    }

    let client: PoolClient | undefined;
    try {
      client = await db.connect();
      await client.query("BEGIN");
      const userResult = await client.query(
        `SELECT id
         FROM usuarios
         WHERE LOWER(email) = $1
         FOR UPDATE`,
        [email]
      );

      if (userResult.rowCount === 0) {
        await client.query("ROLLBACK");
        res.status(404).json({ erro: "Não existe uma conta cadastrada com esse e-mail." });
        return;
      }

      const usuarioId = userResult.rows[0].id as number;
      const novaSenhaHash = await bcrypt.hash(novaSenha, 12);
      await client.query(
        `UPDATE usuarios
         SET senha_hash = $1, senha_redefinicao_obrigatoria = FALSE
         WHERE id = $2`,
        [novaSenhaHash, usuarioId]
      );
      await client.query(
        "DELETE FROM sessoes WHERE sess->>'usuarioId' = $1",
        [String(usuarioId)]
      );
      await client.query("COMMIT");

      res.json({ mensagem: "Senha redefinida com sucesso." });
    } catch (erro) {
      if (client) {
        try {
          await client.query("ROLLBACK");
        } catch (rollbackError) {
          console.error("Erro ao reverter a troca de senha de teste:", rollbackError);
        }
      }

      console.error("Erro ao trocar a senha no modo de teste:", erro);
      res.status(500).json({ erro: "Não foi possível redefinir a senha." });
    } finally {
      client?.release();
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
        `SELECT id, nome, senha_hash, senha_redefinicao_obrigatoria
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
              senhaRedefinicaoObrigatoria: usuario.senha_redefinicao_obrigatoria,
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

  async updatePassword(req: Request, res: Response) {
    const senhaAtual = req.body?.senhaAtual;
    const novaSenha = req.body?.novaSenha;

    if (
      typeof senhaAtual !== "string" ||
      typeof novaSenha !== "string" ||
      !senhaAtual ||
      novaSenha.length < 6 ||
      !passwordPattern.test(novaSenha)
    ) {
      res.status(400).json({
        erro: "Informe a senha atual e uma nova senha com pelo menos 6 caracteres, usando apenas letras, números e !@#$%&*?_-.",
      });
      return;
    }

    try {
      const resultado = await db.query(
        "SELECT senha_hash FROM usuarios WHERE id = $1",
        [req.session.usuarioId]
      );

      if (resultado.rowCount === 0) {
        res.status(404).json({ erro: "Conta não encontrada." });
        return;
      }

      const senhaHashAtual = resultado.rows[0].senha_hash as string;
      if (!(await bcrypt.compare(senhaAtual, senhaHashAtual))) {
        res.status(400).json({ erro: "A senha atual está incorreta." });
        return;
      }

      if (await bcrypt.compare(novaSenha, senhaHashAtual)) {
        res.status(400).json({ erro: "Escolha uma senha diferente da atual." });
        return;
      }

      const novaSenhaHash = await bcrypt.hash(novaSenha, 12);
      const atualizacao = await db.query(
        `UPDATE usuarios
         SET senha_hash = $1, senha_redefinicao_obrigatoria = FALSE
         WHERE id = $2`,
        [novaSenhaHash, req.session.usuarioId]
      );

      if (atualizacao.rowCount === 0) {
        res.status(404).json({ erro: "Conta não encontrada." });
        return;
      }

      res.json({
        mensagem: "Senha atualizada com sucesso.",
        senhaRedefinicaoObrigatoria: false,
      });
    } catch (erro) {
      console.error("Erro ao atualizar a senha:", erro);
      res.status(500).json({ erro: "Não foi possível atualizar a senha." });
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
