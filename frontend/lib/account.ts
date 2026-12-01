import { apiBaseUrl } from "@/lib/products";

export type AccountProfile = {
  id: number;
  nome: string;
  email: string;
  avatarUrl: string | null;
};

type AccountResponse = {
  usuario: AccountProfile;
};

export const accountUpdatedEvent = "nexstock:account-updated";

function isAccountResponse(value: unknown): value is AccountResponse {
  if (!value || typeof value !== "object") return false;
  const response = value as Record<string, unknown>;
  if (!response.usuario || typeof response.usuario !== "object") return false;

  const user = response.usuario as Record<string, unknown>;
  return Number.isSafeInteger(user.id) &&
    typeof user.nome === "string" &&
    typeof user.email === "string" &&
    (user.avatarUrl === null ||
      typeof user.avatarUrl === "string" && /^\/me\/avatar\?v=\d+$/.test(user.avatarUrl));
}

async function readAccountResponse(response: Response): Promise<AccountProfile> {
  const result: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    if (
      result &&
      typeof result === "object" &&
      "erro" in result &&
      typeof result.erro === "string"
    ) {
      throw new Error(result.erro);
    }

    throw new Error(response.status === 401
      ? "Sua sessão expirou. Entre novamente."
      : "Não foi possível salvar os dados da conta.");
  }

  if (!isAccountResponse(result)) {
    throw new Error("O servidor retornou dados de conta inválidos.");
  }

  return {
    ...result.usuario,
    avatarUrl: result.usuario.avatarUrl
      ? `${apiBaseUrl}${result.usuario.avatarUrl}`
      : null,
  };
}

export async function getCurrentAccount(signal?: AbortSignal): Promise<AccountProfile> {
  const response = await fetch(`${apiBaseUrl}/me`, {
    credentials: "include",
    cache: "no-store",
    signal,
  });

  return readAccountResponse(response);
}

export async function updateCurrentAccount(
  nome: string,
  email: string,
  avatar?: string | null
): Promise<AccountProfile> {
  const response = await fetch(`${apiBaseUrl}/me`, {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      nome,
      email,
      ...(avatar !== undefined ? { avatar } : {}),
    }),
  });

  return readAccountResponse(response);
}

export function notifyAccountUpdated(profile: AccountProfile) {
  window.dispatchEvent(
    new CustomEvent(accountUpdatedEvent, { detail: profile })
  );
}
