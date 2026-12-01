"use client";

import { useEffect, useState, type FormEvent } from "react";
import { InventoryProvider } from "@/components/home/inventory-provider";
import { Header } from "@/components/layout/header";
import { Navigation } from "@/components/layout/navigation";
import { CategoriesSettings } from "@/components/config/categories-settings";
import { useUserSettings } from "@/components/config/user-settings-provider";
import { defaultUserSettings } from "@/components/config/user-settings";
import {
  getCurrentAccount,
  notifyAccountUpdated,
  updateCurrentAccount,
} from "@/lib/account";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import styles from "./page.module.css";

function SettingsForm() {
  const { settings, updateSettings, saveSettings, loadError } = useUserSettings();
  const [profile, setProfile] = useState({ nome: "", email: "" });
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadProfile() {
      try {
        const account = await getCurrentAccount(controller.signal);
        setProfile({ nome: account.nome, email: account.email });
      } catch (cause) {
        if (!controller.signal.aborted) {
          setProfileError(cause instanceof Error
            ? cause.message
            : "Não foi possível carregar os dados da conta.");
        }
      } finally {
        if (!controller.signal.aborted) setProfileLoading(false);
      }
    }

    void loadProfile();
    return () => controller.abort();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || profileLoading || profileError) return;

    setSaving(true);
    setFeedback("");
    try {
      const account = await updateCurrentAccount(profile.nome, profile.email);
      setProfile({ nome: account.nome, email: account.email });
      notifyAccountUpdated(account);

      try {
        saveSettings();
        setFeedback("Perfil atualizado no backend e preferências salvas neste navegador.");
      } catch {
        setFeedback("Perfil atualizado no backend, mas não foi possível salvar as preferências neste navegador.");
      }
    } catch (cause) {
      setFeedback(cause instanceof Error
        ? cause.message
        : "Não foi possível atualizar os dados da conta.");
    } finally {
      setSaving(false);
    }
  }

  function restoreDefaults() {
    updateSettings(defaultUserSettings);
    setFeedback("Padrões de aparência restaurados. Salve para aplicar.");
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} onChange={() => setFeedback("")}>
      <div className={styles.grid}>
        <section className={`detail-card ${styles.card}`} aria-labelledby="profile-title">
          <div className={styles.cardHeading}>
            <span className={styles.cardIcon}><Icon name="user" /></span>
            <div>
              <h2 id="profile-title">Perfil do usuário</h2>
              <p>Atualize os dados da sua conta.</p>
            </div>
          </div>
          <label className={styles.field}>
            <span>Nome</span>
            <input
              type="text"
              name="displayName"
              autoComplete="name"
              maxLength={120}
              placeholder="Seu nome"
              value={profile.nome}
              onChange={(event) => setProfile({ ...profile, nome: event.target.value })}
              required
              disabled={profileLoading || Boolean(profileError)}
            />
          </label>
          <label className={styles.field}>
            <span>E-mail</span>
            <input
              type="email"
              name="email"
              autoComplete="email"
              maxLength={160}
              placeholder="voce@exemplo.com"
              value={profile.email}
              onChange={(event) => setProfile({ ...profile, email: event.target.value })}
              required
              disabled={profileLoading || Boolean(profileError)}
            />
          </label>
          <p className={styles.note}>Este e-mail também será usado para entrar na sua conta.</p>
          {profileLoading && <p className={styles.note}>Carregando os dados da conta...</p>}
          {profileError && <p className={styles.feedback} role="alert">{profileError}</p>}
        </section>

        <section className={`detail-card ${styles.card} ${styles.appearanceCard}`} aria-labelledby="appearance-title">
          <div className={styles.cardHeading}>
            <span className={styles.cardIcon}><Icon name="sun" /></span>
            <div>
              <h2 id="appearance-title">Aparência do site</h2>
              <p>Escolha o tema e a cor de destaque do NexStock.</p>
            </div>
          </div>

          <fieldset className={styles.fieldset}>
            <legend>Tema</legend>
            <div className={styles.themeOptions}>
              {([
                { value: "light", label: "Claro", icon: "sun" },
                { value: "dark", label: "Escuro", icon: "moon" },
                { value: "system", label: "Sistema", icon: "monitor" },
              ] as const).map(({ value, label, icon }) => (
                <label key={value} className={styles.themeOption} data-selected={settings.theme === value}>
                  <input
                    type="radio"
                    name="theme"
                    value={value}
                    checked={settings.theme === value}
                    onChange={() => updateSettings({ ...settings, theme: value })}
                  />
                  <Icon name={icon} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className={styles.fieldset}>
            <legend>Cor de destaque</legend>
            <div className={styles.accentOptions}>
              {([
                { value: "orange", label: "Laranja" },
                { value: "blue", label: "Azul" },
                { value: "violet", label: "Violeta" },
              ] as const).map(({ value, label }) => (
                <label key={value} className={styles.accentOption} data-accent={value} data-selected={settings.accent === value}>
                  <input
                    type="radio"
                    name="accent"
                    value={value}
                    checked={settings.accent === value}
                    onChange={() => updateSettings({ ...settings, accent: value })}
                  />
                  <span className={styles.swatch} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </section>

        <section className={`detail-card ${styles.card} ${styles.accessibilityCard}`} aria-labelledby="accessibility-title">
          <div className={styles.cardHeading}>
            <span className={styles.cardIcon}><Icon name="settings" /></span>
            <div>
              <h2 id="accessibility-title">Acessibilidade</h2>
              <p>Ajuste o movimento da interface às suas preferências.</p>
            </div>
          </div>
          <label className={styles.toggleRow}>
            <span>
              <strong>Reduzir animações</strong>
              <small>Desativa transições e movimentos não essenciais no site.</small>
            </span>
            <input
              type="checkbox"
              name="reduceMotion"
              checked={settings.reduceMotion}
              onChange={(event) => updateSettings({ ...settings, reduceMotion: event.target.checked })}
            />
          </label>
        </section>
      </div>

      <footer className={styles.actions}>
        <p className={styles.feedback} role="status" aria-live="polite">
          {feedback || profileError || loadError || "Os dados do perfil serão salvos na sua conta."}
        </p>
        <div className={styles.buttons}>
          <Button variant="secondary" type="button" onClick={restoreDefaults}>Restaurar padrões</Button>
          <Button type="submit" disabled={saving || profileLoading || Boolean(profileError)}>
            <Icon name="check" />
            {saving ? "Salvando..." : "Salvar alterações"}
          </Button>
        </div>
      </footer>
    </form>
  );
}

export default function SystemConfigPage() {
  return (
    <InventoryProvider>
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      <div className="app-shell">
        <Header />
        <Navigation />
        <main id="conteudo" className="app-main" tabIndex={-1}>
          <div className="dashboard-content">
            <header className="page-heading">
              <div>
                <h1>Configurações</h1>
                <p>Gerencie seu perfil, a aparência e as categorias do NexStock.</p>
              </div>
            </header>
            <SettingsForm />
            <CategoriesSettings />
          </div>
        </main>
      </div>
    </InventoryProvider>
  );
}
