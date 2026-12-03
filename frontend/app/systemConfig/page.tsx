"use client";

import Image from "next/image";
import { useEffect, useId, useState, type ChangeEvent, type FormEvent } from "react";
import { InventoryProvider } from "@/components/home/inventory-provider";
import { Header } from "@/components/layout/header";
import { Navigation } from "@/components/layout/navigation";
import { CategoriesSettings } from "@/components/config/categories-settings";
import { useUserSettings } from "@/components/config/user-settings-provider";
import { defaultUserSettings } from "@/components/config/user-settings";
import {
  changeCurrentPassword,
  getCurrentAccount,
  notifyAccountUpdated,
  updateCurrentAccount,
} from "@/lib/account";
import { isValidPassword, sanitizePassword } from "@/lib/password";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import {
  acceptedProductImageTypes,
  maximumProductImageSize,
  readProductImageAsDataUrl,
} from "@/lib/product-image";
import { apiBaseUrl } from "@/lib/products";
import styles from "./page.module.css";

function SettingsForm() {
  const { settings, updateSettings, saveSettings, loadError } = useUserSettings();
  const [profile, setProfile] = useState({
    nome: "",
    email: "",
    avatarUrl: null as string | null,
    senhaRedefinicaoObrigatoria: false,
  });
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState("");
  const [saving, setSaving] = useState(false);
  const [readingPhoto, setReadingPhoto] = useState(false);
  const [avatarDraft, setAvatarDraft] = useState<string | null | undefined>(undefined);
  const [avatarError, setAvatarError] = useState("");
  const [feedback, setFeedback] = useState("");
  const photoInputId = useId();
  const previewAvatar = avatarDraft === undefined ? profile.avatarUrl : avatarDraft;
  const accountInitial = profile.email.trim().charAt(0).toLocaleUpperCase("pt-BR") ||
    profile.nome.trim().charAt(0).toLocaleUpperCase("pt-BR") ||
    "?";
  const themeLabel = settings.theme === "light"
    ? "Claro"
    : settings.theme === "dark"
      ? "Escuro"
      : "Sistema";
  const accentLabel = settings.accent === "orange"
    ? "Laranja"
    : settings.accent === "blue"
      ? "Azul"
      : "Violeta";

  useEffect(() => {
    const controller = new AbortController();

    async function loadProfile() {
      try {
        const account = await getCurrentAccount(controller.signal);
        setProfile(account);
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

  async function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setAvatarError("");
    if (!acceptedProductImageTypes.includes(file.type)) {
      setAvatarError("Escolha uma imagem JPG, PNG ou WebP.");
      input.value = "";
      return;
    }

    if (file.size > maximumProductImageSize) {
      setAvatarError("A imagem deve ter no máximo 3 MB.");
      input.value = "";
      return;
    }

    setReadingPhoto(true);
    try {
      setAvatarDraft(await readProductImageAsDataUrl(file));
      setFeedback("");
    } catch (cause) {
      setAvatarError(cause instanceof Error
        ? cause.message
        : "Não foi possível ler a foto escolhida.");
    } finally {
      setReadingPhoto(false);
      input.value = "";
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || readingPhoto || profileLoading || profileError) return;

    setSaving(true);
    setFeedback("");
    try {
      const account = await updateCurrentAccount(profile.nome, profile.email, avatarDraft);
      setProfile(account);
      setAvatarDraft(undefined);
      notifyAccountUpdated(account);

      try {
        saveSettings();
        setFeedback("Perfil, foto e preferências foram salvos.");
      } catch {
        setFeedback("Perfil e foto salvos; não foi possível salvar as preferências neste navegador.");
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
    <>
    <form className={styles.form} onSubmit={handleSubmit} onChange={() => setFeedback("")}>
      <nav className={styles.sectionNav} aria-label="Atalhos das configurações">
        <a href="#profile-settings"><Icon name="user" />Perfil</a>
        <a href="#password-settings"><Icon name="settings" />Senha</a>
        <a href="#appearance-settings"><Icon name="sun" />Aparência</a>
        <a href="#accessibility-settings"><Icon name="settings" />Acessibilidade</a>
        <a href="#categories-settings"><Icon name="box" />Categorias</a>
      </nav>
      <div className={styles.grid}>
        <section id="profile-settings" className={`detail-card ${styles.card}`} aria-labelledby="profile-title">
          <div className={styles.cardHeading}>
            <span className={styles.cardIcon}><Icon name="user" /></span>
            <div>
              <h2 id="profile-title">Perfil do usuário</h2>
              <p>Seus dados de acesso e identificação.</p>
            </div>
          </div>
          <div className={styles.profilePhotoEditor}>
            <div className={styles.profileAvatar} aria-hidden="true">
              {previewAvatar ? (
                <Image
                  src={previewAvatar}
                  alt=""
                  fill
                  sizes="104px"
                  unoptimized
                  crossOrigin={previewAvatar.startsWith(`${apiBaseUrl}/me/avatar`) ? "use-credentials" : undefined}
                />
              ) : (
                <span>{accountInitial}</span>
              )}
            </div>
            <div className={styles.profilePhotoDetails}>
              <strong>Foto de perfil</strong>
              <p>Personalize sua conta. A foto também aparece no menu do usuário.</p>
              <div className={styles.photoActions}>
                <input
                  className={styles.photoFileInput}
                  id={photoInputId}
                  type="file"
                  accept={acceptedProductImageTypes.join(",")}
                  aria-label="Escolher foto de perfil"
                  onChange={(event) => void handlePhotoChange(event)}
                  disabled={saving || readingPhoto || profileLoading || Boolean(profileError)}
                />
                <label
                  className={styles.photoButton}
                  htmlFor={photoInputId}
                  data-disabled={saving || readingPhoto || profileLoading || Boolean(profileError)}
                >
                  <Icon name="image" />
                  {readingPhoto ? "Lendo foto..." : "Alterar foto"}
                </label>
                <Button
                  variant="secondary"
                  type="button"
                  onClick={() => {
                    setAvatarDraft(null);
                    setAvatarError("");
                    setFeedback("");
                  }}
                  disabled={!previewAvatar || saving || readingPhoto}
                >
                  Remover foto
                </Button>
              </div>
              <small>JPG, PNG ou WebP · Até 3 MB</small>
              {avatarDraft !== undefined && (
                <span className={styles.pendingPhoto}>A alteração será aplicada ao salvar.</span>
              )}
              {avatarError && <p className={styles.photoError} role="alert">{avatarError}</p>}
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

        <section id="appearance-settings" className={`detail-card ${styles.card} ${styles.appearanceCard}`} aria-labelledby="appearance-title">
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
                { value: "light", label: "Claro" },
                { value: "dark", label: "Escuro" },
                { value: "system", label: "Sistema" },
              ] as const).map(({ value, label }) => (
                <label key={value} className={styles.themeOption} data-selected={settings.theme === value}>
                  <input
                    type="radio"
                    name="theme"
                    value={value}
                    checked={settings.theme === value}
                    onChange={() => updateSettings({ ...settings, theme: value })}
                  />
                  <span className={styles.themePreview} data-theme={value} data-accent={settings.accent} aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                  <span className={styles.optionLabel}>
                    {label}
                    {settings.theme === value && <Icon name="check" />}
                  </span>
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
                  <span className={styles.optionLabel}>
                    {label}
                    {settings.accent === value && <Icon name="check" />}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div
            className={styles.appearancePreview}
            data-theme={settings.theme}
            data-accent={settings.accent}
            role="img"
            aria-label={`Prévia do tema ${themeLabel} com destaque ${accentLabel}`}
          >
            <div className={styles.previewHeading}>
              <span><i /></span>
              <div>
                <strong>Prévia do painel</strong>
                <small>{themeLabel} · Destaque {accentLabel}</small>
              </div>
              <Icon name="check" />
            </div>
            <div className={styles.previewWindow}>
              <span className={styles.previewSidebar} />
              <div className={styles.previewContent}>
                <span className={styles.previewTitle} />
                <div><i /><i /><i /></div>
              </div>
            </div>
          </div>
        </section>

        <section id="accessibility-settings" className={`detail-card ${styles.card} ${styles.accessibilityCard}`} aria-labelledby="accessibility-title">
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
          {feedback || profileError || loadError || "As alterações do perfil serão salvas na sua conta."}
        </p>
        <div className={styles.buttons}>
          <Button variant="secondary" type="button" onClick={restoreDefaults}>Restaurar padrões</Button>
          <Button type="submit" disabled={saving || readingPhoto || profileLoading || Boolean(profileError)}>
            <Icon name="check" />
            {saving ? "Salvando..." : readingPhoto ? "Lendo foto..." : "Salvar alterações"}
          </Button>
        </div>
      </footer>
    </form>
    <PasswordSettings
      required={profile.senhaRedefinicaoObrigatoria}
      onPasswordChanged={() => setProfile((current) => ({
        ...current,
        senhaRedefinicaoObrigatoria: false,
      }))}
    />
    </>
  );
}

function PasswordSettings({
  required,
  onPasswordChanged,
}: {
  required: boolean;
  onPasswordChanged: () => void;
}) {
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    if (novaSenha.length < 6) {
      setFeedback("A nova senha deve ter pelo menos 6 caracteres.");
      return;
    }

    if (!isValidPassword(novaSenha)) {
      setFeedback("Use apenas letras, números e os caracteres especiais !@#$%&*?_-.");
      return;
    }

    if (novaSenha !== confirmacao) {
      setFeedback("A confirmação da nova senha não confere.");
      return;
    }

    setSaving(true);
    setFeedback("");
    try {
      await changeCurrentPassword(senhaAtual, novaSenha);
      setSenhaAtual("");
      setNovaSenha("");
      setConfirmacao("");
      onPasswordChanged();
      setFeedback("Senha atualizada com sucesso.");
    } catch (cause) {
      setFeedback(cause instanceof Error
        ? cause.message
        : "Não foi possível atualizar a senha.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      id="password-settings"
      className={`detail-card ${styles.card} ${styles.passwordCard}`}
      aria-labelledby="password-title"
    >
      <div className={styles.cardHeading}>
        <span className={styles.cardIcon}><Icon name="settings" /></span>
        <div>
          <h2 id="password-title">Alterar senha</h2>
          <p>Confirme sua senha atual e escolha uma nova senha com letras, números e !@#$%&*?_-.</p>
        </div>
      </div>
      {required && (
        <p className={styles.securityNotice} role="alert">
          Por segurança, atualize sua senha para voltar a acessar os recursos do sistema.
        </p>
      )}
      <form className={styles.passwordForm} onSubmit={handleSubmit} onChange={() => setFeedback("")}>
        <label className={styles.field}>
          <span>Senha atual</span>
          <input
            type="password"
            name="currentPassword"
            autoComplete="current-password"
            value={senhaAtual}
            onChange={(event) => setSenhaAtual(event.target.value)}
            required
          />
        </label>
        <label className={styles.field}>
          <span>Nova senha</span>
          <input
            type="password"
            name="newPassword"
            autoComplete="new-password"
            minLength={6}
            value={novaSenha}
            onChange={(event) => setNovaSenha(sanitizePassword(event.target.value))}
            required
          />
        </label>
        <label className={styles.field}>
          <span>Confirmar nova senha</span>
          <input
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            minLength={6}
            value={confirmacao}
            onChange={(event) => setConfirmacao(sanitizePassword(event.target.value))}
            required
          />
        </label>
        {feedback && (
          <p className={styles.passwordFeedback} role="status" aria-live="polite">
            {feedback}
          </p>
        )}
        <Button type="submit" disabled={saving}>
          <Icon name="check" />
          {saving ? "Atualizando..." : "Atualizar senha"}
        </Button>
      </form>
    </section>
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
            <header className={styles.hero}>
              <div className={styles.heroCopy}>
                <p className={styles.eyebrow}>PAINEL DA LOJA</p>
                <h1>Configurações</h1>
                <p>Deixe o NexStock com a sua cara e organize sua operação.</p>
              </div>
              <div className={styles.heroBadge}>
                <span><Icon name="settings" /></span>
                <div>
                  <strong>Seu espaço</strong>
                  <small>Preferências da conta</small>
                </div>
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
