import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/register-form";
import { Logo } from "@/components/layout/logo";
import styles from "../page.module.css";

export const metadata: Metadata = {
  title: "Cadastro | NexStock",
  description: "Crie sua conta para acessar o NexStock.",
};

export default function RegisterPage() {
  return (
    <>
      <a className="skip-link" href="#register-name">Pular para o cadastro</a>
      <main className={`${styles.screen} ${styles.registerScreen}`}>
        <header className={styles.branding}>
          <Logo className={styles.logo} />
        </header>

        <aside className={styles.story} aria-labelledby="register-story-title">
          <h2 className={styles.storyTitle} id="register-story-title">Organize seu<br />Estoque</h2>
          <p className={styles.storyCopy}>Crie sua conta.<br />Dê o próximo passo no controle da sua loja.</p>
          <p className={styles.storySignature}>NexStock / Conecte-se ao próximo nível</p>
        </aside>

        <section className={`${styles.formPanel} ${styles.registerFormPanel}`} aria-labelledby="register-title">
          <p className={styles.platformLabel}>Acesso à plataforma</p>
          <div className={`${styles.card} ${styles.registerCard}`}>
            <RegisterForm />
          </div>
          <footer className={styles.copyright}>NexStock © 2026</footer>
        </section>
      </main>
    </>
  );
}
