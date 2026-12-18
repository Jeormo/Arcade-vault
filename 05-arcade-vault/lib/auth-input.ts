import { MAX_NAME_LENGTH } from "@/lib/session";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function readEmail(formData: FormData): string {
  const value = formData.get("email");
  const email = typeof value === "string" ? value.trim() : "";
  return EMAIL_PATTERN.test(email) ? email : "";
}
export function readCredentials(formData: FormData) {
  const email = readEmail(formData);
  const password = formData.get("password");
  return email && typeof password === "string" && password
    ? { email, password }
    : null;
}
export function normalizeAlias(value: unknown): string {
  const alias = typeof value === "string" ? value.trim().toUpperCase() : "";
  return alias.length <= MAX_NAME_LENGTH ? alias : "";
}

// Política de arcade-vault-dev. Solo se aplica al crear o cambiar la contraseña.
export const MIN_PASSWORD_LENGTH = 6;
export const passwordHint = `Usa al menos ${MIN_PASSWORD_LENGTH} caracteres.`;

export function validateNewPassword(data: FormData) {
  const password = data.get("password");
  if (typeof password !== "string" || !password || password !== data.get("confirmation"))
    return "Introduce la misma contraseña en ambos campos.";
  if (Array.from(password).length < MIN_PASSWORD_LENGTH) return passwordHint;
  return null;
}

export function validateAccess(data: FormData, register: boolean) {
  if (register && !normalizeAlias(data.get("name")))
    return "Introduce un alias de entre 1 y 14 caracteres.";
  if (!readEmail(data)) return "Introduce un correo electrónico válido.";
  if (!data.get("password")) return "Introduce tu contraseña.";
  return register ? validateNewPassword(data) : null;
}
