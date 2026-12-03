import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { Logo } from "@/components/layout/logo";
import styles from "../page.module.css";

export const metadata: Metadata = {
  title: "Redefinir senha | NexStock",
  description: "Escolha uma nova senha para acessar sua conta NexStock.",
};

export default function ResetPasswordPage() {
  return (
    <>
      <a className="skip-link" href="#password-title">Pular para a redefinição de senha</a>
      <main className={styles.screen}>
        <header className={styles.branding}>
          <Logo className={styles.logo} />
        </header>
        <aside className={styles.story} aria-labelledby="reset-story-title">
          <h2 className={styles.storyTitle} id="reset-story-title">Recupere seu<br />acesso</h2>
          <p className={styles.storyCopy}>Defina uma nova senha e volte a gerenciar seu estoque.</p>
          <p className={styles.storySignature}>NexStock / Acesso seguro à sua conta</p>
        </aside>
        <section className={styles.formPanel} aria-label="Redefinir senha">
          <div className={styles.card}>
            <Suspense fallback={<p>Carregando formulário...</p>}>
              <ResetPasswordForm />
            </Suspense>
          </div>
          <footer className={styles.copyright}>NexStock © 2026</footer>
        </section>
      </main>
    </>
  );
}
