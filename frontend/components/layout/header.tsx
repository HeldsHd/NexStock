"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useInventory } from "@/components/home/inventory-provider";
import { Icon } from "@/components/ui/icon";
import { Logo } from "@/components/layout/logo";
import { apiBaseUrl } from "@/lib/products";

type AccountResponse = {
  usuario: {
    id: number;
    nome: string;
  };
};

function isAccountResponse(value: unknown): value is AccountResponse {
  if (!value || typeof value !== "object") return false;
  const account = value as Record<string, unknown>;
  if (!account.usuario || typeof account.usuario !== "object") return false;

  const user = account.usuario as Record<string, unknown>;
  return Number.isSafeInteger(user.id) && typeof user.nome === "string";
}

export function Header() {
  const router = useRouter();
  const { products, summary, loading, error } = useInventory();
  const [accountName, setAccountName] = useState("");
  const [accountError, setAccountError] = useState("");
  const [logoutError, setLogoutError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const searchId = useId();
  const notificationsId = useId();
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
        const response = await fetch(`${apiBaseUrl}/me`, {
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        });
        const result: unknown = await response.json().catch(() => null);

        if (!response.ok || !isAccountResponse(result)) {
          throw new Error("Não foi possível identificar a loja desta conta.");
        }

        setAccountName(result.usuario.nome);
      } catch (cause) {
        if (!controller.signal.aborted) {
          setAccountError(cause instanceof Error
            ? cause.message
            : "Não foi possível identificar a loja desta conta.");
        }
      }
    }

    void loadAccount();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    function closeOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) {
        setSearchOpen(false);
        setNotificationsOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, []);

  function openSearch() {
    setSearchOpen(true);
    setNotificationsOpen(false);
    searchRef.current?.focus();
  }

  return (
    <header className="app-header" ref={headerRef} onKeyDown={(event) => {
      if (event.key === "Escape") {
        setSearchOpen(false);
        setNotificationsOpen(false);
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
                    <div><strong>{product.name}</strong><span>{product.sku}</span></div>
                    <span>{product.quantity} em estoque</span>
                  </li>
                ))}
              </ul>
            ) : <p>Nenhum produto encontrado.</p>}
          </div>
        )}
      </div>
      <div className="header-actions">
        <span
          className="header-account"
          title={logoutError || accountError || accountName}
          aria-live="polite"
        >
          {logoutError
            ? "Falha ao sair"
            : accountName
            ? `Loja de ${accountName}`
            : accountError
              ? "Loja indisponível"
              : "Carregando loja..."}
        </span>
        <button
          className="header-logout"
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut ? "Saindo..." : "Sair"}
        </button>
        <button className="icon-button mobile-search-toggle" type="button" aria-label="Abrir busca" aria-expanded={searchOpen} aria-controls={searchId} onClick={openSearch}>
          <Icon name="search" />
        </button>
        <div className="notifications">
          <button className="icon-button notification-button" type="button" aria-label="Notificações de estoque" aria-expanded={notificationsOpen} aria-controls={notificationsId} onClick={() => { setNotificationsOpen((open) => !open); setSearchOpen(false); }}>
            <Icon name="bell" />
            <span className="notification-dot" />
          </button>
          {notificationsOpen && (
            <section id={notificationsId} className="header-popover notification-popover" aria-label="Notificações">
              <h2>Atenção à reposição</h2>
              <p>{loading || error ? "Dados de estoque indisponíveis." : `${summary.lowStock} produtos com estoque baixo e ${summary.outOfStock} esgotados.`}</p>
              <a href="#reposicao" onClick={() => setNotificationsOpen(false)}>Ver resumo de reposição</a>
            </section>
          )}
        </div>
      </div>
    </header>
  );
}
