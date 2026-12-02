import { apiBaseUrl } from "@/lib/products";

export type AccountProfile = {
  id: number;
  nome: string;
  email: string;
  avatarUrl: string | null;
  senhaRedefinicaoObrigatoria: boolean;
};

type AccountResponse = {
  usuario: AccountProfile;
};

type PasswordChangeResponse = {
  senhaRedefinicaoObrigatoria: boolean;
};

type PasswordResetRequestResponse = {
  mensagem: string;
  modo: "admin" | "teste";
};

async function postPasswordRequest(
  path: string,
  body: Record<string, string>,
  fallback: string
): Promise<string> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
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

    throw new Error(fallback);
  }

  if (
    !result ||
    typeof result !== "object" ||
    !("mensagem" in result) ||
    typeof result.mensagem !== "string"
  ) {
    throw new Error("O servidor retornou uma resposta inválida.");
  }

  return result.mensagem;
}

export const accountUpdatedEvent = "nexstock:account-updated";

function isAccountResponse(value: unknown): value is AccountResponse {
  if (!value || typeof value !== "object") return false;
  const response = value as Record<string, unknown>;
  if (!response.usuario || typeof response.usuario !== "object") return false;

  const user = response.usuario as Record<string, unknown>;
  return Number.isSafeInteger(user.id) &&
    typeof user.nome === "string" &&
    typeof user.email === "string" &&
    typeof user.senhaRedefinicaoObrigatoria === "boolean" &&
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

export async function changeCurrentPassword(
  senhaAtual: string,
  novaSenha: string
): Promise<PasswordChangeResponse> {
  const response = await fetch(`${apiBaseUrl}/me/senha`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ senhaAtual, novaSenha }),
  });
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

    throw new Error("Não foi possível atualizar a senha.");
  }

  if (
    !result ||
    typeof result !== "object" ||
    !("senhaRedefinicaoObrigatoria" in result) ||
    typeof result.senhaRedefinicaoObrigatoria !== "boolean"
  ) {
    throw new Error("O servidor retornou uma resposta inválida ao atualizar a senha.");
  }

  return { senhaRedefinicaoObrigatoria: result.senhaRedefinicaoObrigatoria };
}

export async function requestPasswordReset(
  email: string
): Promise<PasswordResetRequestResponse> {
  const response = await fetch(`${apiBaseUrl}/senha/recuperar`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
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

    throw new Error("Não foi possível solicitar a redefinição de senha.");
  }

  if (
    !result ||
    typeof result !== "object" ||
    !("mensagem" in result) ||
    typeof result.mensagem !== "string" ||
    !("modo" in result) ||
    result.modo !== "admin" && result.modo !== "teste"
  ) {
    throw new Error("O servidor retornou uma resposta inválida.");
  }

  return { mensagem: result.mensagem, modo: result.modo };
}

export async function resetPasswordForTest(
  email: string,
  novaSenha: string
): Promise<string> {
  return postPasswordRequest(
    "/senha/redefinir-teste",
    { email, novaSenha },
    "Não foi possível redefinir a senha no modo de teste."
  );
}

export function notifyAccountUpdated(profile: AccountProfile) {
  window.dispatchEvent(
    new CustomEvent(accountUpdatedEvent, { detail: profile })
  );
}
