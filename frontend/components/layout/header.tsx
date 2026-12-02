"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useInventory } from "@/components/home/inventory-provider";
import { Icon } from "@/components/ui/icon";
import { Logo } from "@/components/layout/logo";
import {
  accountUpdatedEvent,
  getCurrentAccount,
  type AccountProfile,
} from "@/lib/account";
import { apiBaseUrl } from "@/lib/products";

export function Header() {
  const router = useRouter();
  const { products, summary, loading, error } = useInventory();
  const [account, setAccount] = useState<AccountProfile | null>(null);
  const [accountError, setAccountError] = useState("");
  const [logoutError, setLogoutError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const searchId = useId();
  const notificationsId = useId();
  const profileMenuId = useId();
  const accountInitial = account?.email.trim().charAt(0).toLocaleUpperCase("pt-BR") ||
    account?.nome.trim().charAt(0).toLocaleUpperCase("pt-BR") ||
    "?";
  const normalizedQuery = query.trim().toLocaleLowerCase("pt-BR");
  const results = products.filter((product) => `${product.name} ${product.sku}`.toLocaleLowerCase("pt-BR").includes(normalizedQuery));

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);
    setLogoutError("");

    try {
      const response = await fetch(`${apiBaseUrl}/logout`, {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok && response.status !== 401) {
        const result: unknown = await response.json().catch(() => null);
        const message = result && typeof result === "object" &&
          "erro" in result && typeof result.erro === "string"
          ? result.erro
          : "Não foi possível encerrar a sessão.";
        throw new Error(message);
      }

      setProfileOpen(false);
      router.replace("/");
      router.refresh();
    } catch (cause) {
      setLogoutError(cause instanceof Error
        ? cause.message
        : "Não foi possível encerrar a sessão.");
    } finally {
      setLoggingOut(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadAccount() {
      try {
        const account = await getCurrentAccount(controller.signal);
        setAccount(account);
      } catch (cause) {
        if (!controller.signal.aborted) {
          setAccountError(cause instanceof Error
            ? cause.message
            : "Não foi possível identificar a loja desta conta.");
        }
      }
    }

    function handleAccountUpdated(event: Event) {
      const account = (event as CustomEvent<AccountProfile>).detail;
      setAccount(account);
      setAccountError("");
    }

    void loadAccount();
    window.addEventListener(accountUpdatedEvent, handleAccountUpdated);
    return () => {
      controller.abort();
      window.removeEventListener(accountUpdatedEvent, handleAccountUpdated);
    };
  }, []);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    function closeOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) {
        setSearchOpen(false);
        setNotificationsOpen(false);
        setProfileOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, []);

  function openSearch() {
    setSearchOpen(true);
    setNotificationsOpen(false);
    setProfileOpen(false);
    searchRef.current?.focus();
  }

  function openRestockSummary() {
    setNotificationsOpen(false);
    router.push("/replacement");
  }

  return (
    <header className="app-header" ref={headerRef} onKeyDown={(event) => {
      if (event.key === "Escape") {
        setSearchOpen(false);
        setNotificationsOpen(false);
        setProfileOpen(false);
      }
    }}>
      <Logo />
      <div id={searchId} className="header-search" data-open={searchOpen}>
        <div className="search-field" role="search">
          <Icon name="search" />
          <input ref={searchRef} type="search" aria-label="Buscar produtos no estoque" placeholder="Buscar no estoque..." value={query} onFocus={openSearch} onChange={(event) => setQuery(event.target.value)} />
          <button className="icon-button search-close" type="button" aria-label="Fechar busca" onClick={() => { setSearchOpen(false); setQuery(""); }}>
            <Icon name="close" />
          </button>
        </div>
        {searchOpen && normalizedQuery && (
          <div className="header-popover search-results" role="status">
            <h2>Resultados da busca</h2>
            <p className="search-sample-note">{loading ? "Carregando produtos..." : "Busca nos produtos cadastrados no estoque."}</p>
            {loading ? null : error ? (
              <p>Produtos indisponíveis. Verifique a conexão com o servidor.</p>
            ) : results.length ? (
              <ul>
                {results.slice(0, 5).map((product) => (
                  <li key={product.sku}>
                    <Link href={`/Stock?product=${product.id}`}>
                      <div><strong>{product.name}</strong><span>{product.sku}</span></div>
                      <span>{product.quantity} em estoque</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p>Nenhum produto encontrado.</p>}
          </div>
        )}
      </div>
      <div className="header-actions">
        <div className="header-profile">
          <button
            className="header-profile-trigger"
            type="button"
            aria-label="Abrir menu da conta"
            aria-haspopup="menu"
            aria-expanded={profileOpen}
            aria-controls={profileMenuId}
            title={accountError || undefined}
            onClick={() => {
              setProfileOpen((open) => !open);
              setSearchOpen(false);
              setNotificationsOpen(false);
            }}
          >
            <span className="header-profile-avatar" aria-hidden="true">
              {account?.avatarUrl ? (
                <Image src={account.avatarUrl} alt="" fill sizes="36px" unoptimized crossOrigin="use-credentials" />
              ) : accountInitial}
            </span>
            <span className="header-profile-name">
              {account?.nome ?? (accountError ? "Conta indisponível" : "Carregando...")}
            </span>
            <Icon className="header-profile-chevron" name="chevron-down" />
          </button>
          {profileOpen && (
            <div className="header-profile-menu" id={profileMenuId} role="menu" aria-label="Conta">
              <div className="header-profile-menu-heading">
                <span className="header-profile-avatar" aria-hidden="true">
                  {account?.avatarUrl ? (
                    <Image src={account.avatarUrl} alt="" fill sizes="40px" unoptimized crossOrigin="use-credentials" />
                  ) : accountInitial}
                </span>
                <div>
                  <strong>{account?.nome ?? "Conta NexStock"}</strong>
                  <span>{accountError || "Gerencie sua sessão"}</span>
                </div>
              </div>
              <div className="header-profile-menu-divider" />
              <button
                className="header-logout"
                type="button"
                role="menuitem"
                onClick={handleLogout}
                disabled={loggingOut}
              >
                <Icon name="log-out" />
                <span>{loggingOut ? "Saindo..." : "Sair"}</span>
              </button>
              {logoutError && <p className="header-profile-error" role="alert">{logoutError}</p>}
            </div>
          )}
        </div>
        <button className="icon-button mobile-search-toggle" type="button" aria-label="Abrir busca" aria-expanded={searchOpen} aria-controls={searchId} onClick={openSearch}>
          <Icon name="search" />
        </button>
        <div className="notifications">
          <button className="icon-button notification-button" type="button" aria-label="Notificações de estoque" aria-expanded={notificationsOpen} aria-controls={notificationsId} onClick={() => { setNotificationsOpen((open) => !open); setSearchOpen(false); setProfileOpen(false); }}>
            <Icon name="bell" />
            <span className="notification-dot" />
          </button>
          {notificationsOpen && (
            <section id={notificationsId} className="header-popover notification-popover" aria-labelledby={`${notificationsId}-title`}>
              <div className="notification-popover-heading">
                <span className="notification-popover-icon"><Icon name="bell" /></span>
                <div>
                  <h2 id={`${notificationsId}-title`}>Atenção à reposição</h2>
                  <p>Resumo dos produtos que precisam de atenção.</p>
                </div>
              </div>
              {loading || error ? (
                <p className="notification-popover-status" role="status">
                  {loading ? "Carregando os dados do estoque..." : "Não foi possível carregar o resumo do estoque."}
                </p>
              ) : (
                <div className="notification-counts" aria-label="Resumo dos níveis do estoque">
                  <div className="notification-count notification-count--low" data-empty={summary.lowStock === 0}>
                    <strong>{summary.lowStock}</strong>
                    <span>Estoque baixo</span>
                  </div>
                  <div className="notification-count notification-count--out" data-empty={summary.outOfStock === 0}>
                    <strong>{summary.outOfStock}</strong>
                    <span>Esgotados</span>
                  </div>
                </div>
              )}
              <button
                className="notification-action"
                type="button"
                onClick={openRestockSummary}
              >
                Ver produtos para repor
                <Icon name="arrow-right" />
              </button>
            </section>
          )}
        </div>
      </div>
    </header>
  );
}
