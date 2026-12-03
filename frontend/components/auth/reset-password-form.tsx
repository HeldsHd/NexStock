"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import Input from "@/components/input";
import { Button } from "@/components/ui/button";
import { resetPasswordForTest } from "@/lib/account";
import { isValidPassword, sanitizePassword } from "@/lib/password";

import styles from "./login-form.module.css";

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") ?? "";
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);
  const [complete, setComplete] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    if (novaSenha.length < 6) {
      setFeedback("A nova senha deve ter pelo menos 6 caracteres.");
      return;
    }
    if (novaSenha !== confirmacao) {
      setFeedback("A confirmação da nova senha não confere.");
      return;
    }
    if (!isValidPassword(novaSenha)) {
      setFeedback("Use apenas letras, números e os caracteres especiais !@#$%&*?_-.");
      return;
    }

    setLoading(true);
    setFeedback("");
    try {
      await resetPasswordForTest(email, novaSenha);
      setComplete(true);
    } catch (cause) {
      setFeedback(cause instanceof Error
        ? cause.message
        : "Não foi possível redefinir a senha.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.content}>
      <header className={styles.intro}>
        <p className={styles.eyebrow}>Recuperação de acesso</p>
        <h1 className={styles.title} id="password-title">Redefinir senha</h1>
        <p className={styles.description}>
          Escolha uma nova senha com pelo menos 6 caracteres. Use letras, números e !@#$%&*?_-
        </p>
      </header>

      {complete ? (
        <div className={styles.form}>
          <p className={styles.help} role="status">
            Senha redefinida. Por segurança, as sessões existentes foram encerradas.
          </p>
          <Link className={styles.registerLink} href="/">Ir para o login</Link>
        </div>
      ) : email ? (
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.fields}>
            <Input
              id="account-email"
              name="email"
              label="E-mail da conta"
              type="email"
              value={email}
              readOnly
              required
            />
            <Input
              id="new-password"
              name="newPassword"
              label="Nova senha"
              type="password"
              autoComplete="new-password"
              minLength={6}
              value={novaSenha}
              onChange={(event) => setNovaSenha(sanitizePassword(event.target.value))}
              required
            />
            <Input
              id="confirm-password"
              name="confirmPassword"
              label="Confirmar nova senha"
              type="password"
              autoComplete="new-password"
              minLength={6}
              value={confirmacao}
              onChange={(event) => setConfirmacao(sanitizePassword(event.target.value))}
              required
            />
          </div>
          {feedback && <p className={styles.feedback} role="alert">{feedback}</p>}
          <Button
            type="submit"
            className={styles.submit}
            disabled={loading}
          >
            {loading ? "Salvando..." : "Salvar nova senha"}
          </Button>
        </form>
      ) : (
        <div className={styles.form}>
          <p className={styles.feedback} role="alert">
            A solicitação de redefinição está incompleta.
          </p>
          <Link className={styles.registerLink} href="/">Voltar para o login</Link>
        </div>
      )}
    </div>
  );
}
