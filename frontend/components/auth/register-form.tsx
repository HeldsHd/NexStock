"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Input from "@/components/input";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { isValidPassword, sanitizePassword } from "@/lib/password";
import styles from "./login-form.module.css";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export function RegisterForm() {
  const router = useRouter();
  const submittingRef = useRef(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [feedback, setFeedback] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;

    const formData = new FormData(event.currentTarget);
    const nome = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const senha = String(formData.get("password") ?? "");
    const confirmarSenha = String(formData.get("confirmPassword") ?? "");

    setFeedback("");
    setSuccess("");

    if (!nome || !email || !senha || !confirmarSenha) {
      setFeedback("Preencha todos os campos.");
      return;
    }
    if (senha.length < 6) {
      setFeedback("A senha deve ter pelo menos 6 caracteres.");
      return;
    }
    if (!isValidPassword(senha)) {
      setFeedback("Use apenas letras, números e os caracteres especiais !@#$%&*?_-.");
      return;
    }
    if (senha !== confirmarSenha) {
      setFeedback("As senhas não conferem.");
      return;
    }

    submittingRef.current = true;
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/cadastro`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome, email, senha }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setFeedback(
          typeof data?.erro === "string"
            ? data.erro
            : "Não foi possível realizar o cadastro."
        );
        return;
      }

      setSuccess("Cadastro realizado! Redirecionando para o login...");
      window.setTimeout(() => router.replace("/"), 1200);
    } catch (error) {
      console.error("Erro ao conectar com o backend:", error);
      setFeedback("Não foi possível conectar ao servidor.");
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  }

  return (
    <div className={`${styles.content} ${styles.registerContent}`}>
      <header className={styles.intro}>
        <p className={styles.eyebrow}>Novo usuário</p>
        <h1 className={styles.title} id="register-title">Criar conta</h1>
        <p className={styles.description}>
          Preencha os dados para acessar o NexStock. A senha aceita letras, números e !@#$%&*?_-, com no mínimo 6 caracteres.
        </p>
      </header>

      <form
        className={`${styles.form} ${styles.registerForm}`}
        onSubmit={handleSubmit}
        onChange={() => {
          setFeedback("");
          setSuccess("");
        }}
        aria-labelledby="register-title"
        aria-busy={loading}
      >
        <div className={`${styles.fields} ${styles.registerFields}`}>
          <Input
            id="register-name"
            name="name"
            label="Nome"
            type="text"
            placeholder="Seu nome"
            autoComplete="name"
            maxLength={120}
            required
          />
          <Input
            id="register-email"
            name="email"
            label="E-mail"
            type="email"
            placeholder="seu@email.com"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={160}
            required
          />
          <Input
            id="register-password"
            name="password"
            label="Senha"
            type={passwordVisible ? "text" : "password"}
            placeholder="Mínimo de 6 caracteres"
            autoComplete="new-password"
            minLength={6}
            value={password}
            onChange={(event) => setPassword(sanitizePassword(event.target.value))}
            required
            trailing={
              <button
                className={`icon-button ${styles.passwordToggle}`}
                type="button"
                aria-label={passwordVisible ? "Ocultar senha" : "Mostrar senha"}
                aria-pressed={passwordVisible}
                aria-controls="register-password"
                onClick={() => setPasswordVisible((visible) => !visible)}
              >
                <Icon name={passwordVisible ? "eye-off" : "eye"} />
              </button>
            }
          />
          <Input
            id="register-confirm-password"
            name="confirmPassword"
            label="Confirmar senha"
            type={passwordVisible ? "text" : "password"}
            placeholder="Repita sua senha"
            autoComplete="new-password"
            minLength={6}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(sanitizePassword(event.target.value))}
            required
          />
        </div>

        {feedback && <p className={styles.feedback} role="alert">{feedback}</p>}
        {success && <p className={styles.help} role="status">{success}</p>}

        <Button type="submit" className={styles.submit} disabled={loading}>
          {loading ? "Cadastrando..." : "Criar conta"}
          {!loading && <Icon name="arrow-right" />}
        </Button>
      </form>

      <p className={styles.caption}>
        Já possui uma conta? <Link className={styles.registerLink} href="/">Entrar</Link>
      </p>
    </div>
  );
}
