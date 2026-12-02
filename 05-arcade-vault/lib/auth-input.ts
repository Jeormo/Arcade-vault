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
