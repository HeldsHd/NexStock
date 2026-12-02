
"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import Input from "@/components/input";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { requestPasswordReset } from "@/lib/account";

import styles from "./login-form.module.css";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export function LoginForm() {
  const router = useRouter();
  const recoveryId = useId();
  const submittingRef = useRef(false);

  const [passwordVisible, setPasswordVisible] = useState(false);
  const [recoveryVisible, setRecoveryVisible] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [recoveryMessage, setRecoveryMessage] = useState("");
  const [recoveryError, setRecoveryError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);

  async function handlePasswordRecovery() {
    if (submittingRef.current) return;

    submittingRef.current = true;
    setLoading(true);
    setRecoveryError("");
    setRecoveryMessage("");

    try {
      const result = await requestPasswordReset(recoveryEmail.trim().toLowerCase());
      if (result.modo === "teste") {
        router.push(
          `/redefinir-senha?email=${encodeURIComponent(recoveryEmail.trim().toLowerCase())}`
        );
        return;
      }

      setRecoveryMessage(result.mensagem);
    } catch (error) {
      setRecoveryError(error instanceof Error
        ? error.message
        : "Não foi possível solicitar a redefinição de senha.");
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (recoveryVisible) {
      await handlePasswordRecovery();
      return;
    }

    if (submittingRef.current) return;

    const formData = new FormData(event.currentTarget);

    const email = String(formData.get("email") ?? "")
      .trim()
      .toLowerCase();

    const senha = String(formData.get("password") ?? "");
    const lembrar = formData.get("remember") === "on";

    if (!email || !senha) {
      setFeedback("Preencha seu e-mail e senha.");
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    setFeedback("");

    try {
      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          email,
          senha,
          lembrar,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setFeedback(
          typeof data?.erro === "string"
            ? data.erro
            : "Não foi possível realizar o login."
        );
        return;
      }

      // O backend confirmou o login; usuários com redefinição pendente vão às configurações.
      router.replace(
        data?.usuario?.senhaRedefinicaoObrigatoria
          ? "/systemConfig#password-settings"
          : "/home"
      );
      router.refresh();
    } catch (error) {
      console.error("Erro ao conectar com o backend:", error);

      setFeedback(
        "Não foi possível conectar ao servidor. Verifique se o backend está funcionando."
      );
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  }

  return (
    <div className={styles.content}>
      <header className={styles.intro}>
        <p className={styles.eyebrow}>
          Bem-vindo de volta
        </p>

        <h1 className={styles.title} id="login-title">
          Login
        </h1>

        <p className={styles.description}>
          Acesse sua conta e assuma o controle.
        </p>
      </header>

      <form
        className={styles.form}
        onSubmit={handleSubmit}
        onChange={() => {
          setFeedback("");
          setRecoveryError("");
          setRecoveryMessage("");
        }}
        aria-labelledby="login-title"
        aria-busy={loading}
      >
        {recoveryVisible ? (
          <div className={styles.fields} id={recoveryId}>
            <Input
              id="recovery-email"
              name="recoveryEmail"
              label="E-mail cadastrado"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              value={recoveryEmail}
              onChange={(event) => setRecoveryEmail(event.target.value)}
              required
            />
            {recoveryMessage && (
              <p className={styles.help} role="status">{recoveryMessage}</p>
            )}
            {recoveryError && (
              <p className={styles.feedback} role="alert">{recoveryError}</p>
            )}
          </div>
        ) : (
          <div className={styles.fields}>
            <Input
              id="login-email"
              name="email"
              label="E-mail"
              type="email"
              placeholder="seu@email.com"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={loginEmail}
              onChange={(event) => setLoginEmail(event.target.value)}
              required
            />

            <Input
              id="login-password"
              name="password"
              label="Senha"
              type={passwordVisible ? "text" : "password"}
              placeholder="Digite sua senha"
              autoComplete="current-password"
              required
              trailing={
                <button
                  className={`icon-button ${styles.passwordToggle}`}
                  type="button"
                  aria-label={
                    passwordVisible
                      ? "Ocultar senha"
                      : "Mostrar senha"
                  }
                  aria-pressed={passwordVisible}
                  aria-controls="login-password"
                  onClick={() =>
                    setPasswordVisible((visible) => !visible)
                  }
                >
                  <Icon
                    name={passwordVisible ? "eye-off" : "eye"}
                  />
                </button>
              }
            />
          </div>
        )}

        <div className={styles.options}>
          {!recoveryVisible && (
            <label className={styles.remember}>
              <input
                className={styles.checkbox}
                type="checkbox"
                name="remember"
              />

              <span>Lembrar de mim</span>
            </label>
          )}

          <button
            className={styles.forgot}
            type="button"
            aria-expanded={recoveryVisible}
            aria-controls={recoveryId}
            onClick={() => {
              if (!recoveryVisible) setRecoveryEmail(loginEmail);
              setRecoveryVisible((visible) => !visible);
              setRecoveryMessage("");
              setRecoveryError("");
              setFeedback("");
            }}
          >
            {recoveryVisible ? "Voltar para o login" : "Esqueceu a senha?"}
          </button>
        </div>

        {!recoveryVisible && feedback && (
          <p className={styles.feedback} role="alert">
            {feedback}
          </p>
        )}

        <Button
          type="submit"
          className={styles.submit}
          disabled={loading}
        >
          {loading
            ? recoveryVisible ? "Enviando..." : "Entrando..."
            : recoveryVisible ? "Continuar" : "Entrar"}

          {!loading && (
            <Icon name="arrow-right" />
          )}
        </Button>
      </form>

      <p className={styles.caption}>
        Ainda não possui uma conta? <Link className={styles.registerLink} href="/cadastro">Cadastre-se</Link>
      </p>
    </div>
  );
}
