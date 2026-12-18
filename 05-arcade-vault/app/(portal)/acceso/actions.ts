"use server";
import { redirect } from "next/navigation";
import { normalizeAlias, readCredentials, readEmail, validateAccess, validateNewPassword } from "@/lib/auth-input";
import { createIsolatedSupabaseClient, createSupabaseServerClient } from "@/lib/supabase/server";
const unavailable =
  "El servicio de acceso no está disponible. Inténtalo de nuevo.";
const logoutError = "No se pudo cerrar la sesión. Inténtalo de nuevo.";
function emailDestination(path: "/acceso/confirmar" | "/acceso/nueva-contrasena") {
  const origin = new URL(process.env.APP_URL ?? "");
  if (origin.protocol !== "https:" && !(origin.protocol === "http:" && process.env.NODE_ENV !== "production"))
    throw new Error("APP_URL requiere un origen válido.");
  if (origin.username || origin.password || origin.pathname !== "/" || origin.search || origin.hash)
    throw new Error("APP_URL debe contener solo el origen.");
  return new URL(path, origin).href;
}

// Solo los errores independientes del destinatario cambian la respuesta pública.
function mailServiceUnavailable(error: { code?: string; status?: number; name: string }) {
  return error.name === "AuthRetryableFetchError" ||
    error.status === 401 ||
    error.code === "request_timeout" ||
    error.code === "over_request_rate_limit" ||
    error.code === "email_provider_disabled" ||
    error.code === "signup_disabled";
}
export type AuthResult =
  | { status: "error"; message: string }
  | { status: "confirmation-pending"; message: string; email: string };

function confirmationPending(email: string): AuthResult {
  return {
    status: "confirmation-pending",
    message: "Revisa tu correo. Si tu cuenta necesita confirmación, recibirás un enlace para confirmarla.",
    email,
  };
}

function authError(message: string): AuthResult {
  return { status: "error", message };
}

export async function authenticate(
  mode: "login" | "register",
  formData: FormData,
): Promise<AuthResult> {
  if (mode !== "login" && mode !== "register") return authError(unavailable);
  const problem = validateAccess(formData, mode === "register");
  if (problem) return authError(problem);
  const credentials = readCredentials(formData);
  if (!credentials) return authError("Introduce un correo válido y tu contraseña.");
  const alias = normalizeAlias(formData.get("name"));
  try {
    if (mode === "register") {
      const supabase = createIsolatedSupabaseClient();
      if (!supabase) return authError(unavailable);
      const { data, error } = await supabase.auth.signUp({
        ...credentials,
        options: {
          data: { display_name: alias },
          emailRedirectTo: emailDestination("/acceso/confirmar"),
        },
      });
      if (error?.code === "user_already_exists" || error?.code === "email_exists")
        return confirmationPending(credentials.email);
      if (error?.code === "weak_password") {
        return authError("La contraseña no cumple los requisitos de seguridad. Elige una contraseña más segura.");
      }
      if (error || !data.user)
        return authError("No se pudo crear la cuenta con esos datos.");
      if (data.session) {
        await supabase.auth.signOut({ scope: "local" });
        return authError(unavailable);
      }
      return confirmationPending(credentials.email);
    }
    const supabase = await createSupabaseServerClient({ writable: true });
    if (!supabase) return authError(unavailable);
    const { error } = await supabase.auth.signInWithPassword(credentials);
    if (error?.code === "email_not_confirmed") {
      return {
        status: "confirmation-pending",
        email: credentials.email,
        message: "Para iniciar sesión, abre el enlace de tu correo y pulsa «Confirmar cuenta». Si necesitas otro enlace, puedes solicitarlo aquí.",
      };
    }
    if (error) return authError("No se pudo iniciar sesión con ese correo y contraseña.");
  } catch {
    return authError(unavailable);
  }
  redirect("/biblioteca");
}

type ConfirmationState =
  | { status: "idle" }
  | { status: "confirmed"; cleanupWarning?: string }
  | { status: "invalid" | "error"; message: string };

export async function confirmAccount(
  _previous: ConfirmationState,
  formData: FormData,
): Promise<ConfirmationState> {
  const tokenHash = formData.get("token_hash");
  const invalid: ConfirmationState = {
    status: "invalid",
    message: "El enlace no es válido, ha vencido o ya se usó.",
  };
  if (typeof tokenHash !== "string" || !tokenHash.trim() || tokenHash.length > 256) return invalid;

  const failure: ConfirmationState = { status: "error", message: unavailable };
  try {
    const supabase = createIsolatedSupabaseClient();
    if (!supabase) return failure;
    const { data, error } = await supabase.auth.verifyOtp({ type: "signup", token_hash: tokenHash });
    if (error) return error.code === "otp_expired" ? invalid : failure;
    if (!data.session) return failure;
    // El enlace ya se consumió, incluso si falla el cierre de la sesión temporal.
    try {
      const { error: logoutError } = await supabase.auth.signOut({ scope: "local" });
      if (logoutError) throw logoutError;
    } catch {
      return {
        status: "confirmed",
        cleanupWarning: "No se pudo comprobar el cierre de la sesión temporal del servidor.",
      };
    }
    return { status: "confirmed" };
  } catch {
    return failure;
  }
}

export async function resendConfirmation(formData: FormData) {
  const email = readEmail(formData);
  if (!email) return { ok: false, message: "Introduce un correo electrónico válido." };
  const failure = { ok: false, message: "No se pudo procesar el reenvío. Inténtalo más tarde." };
  try {
    const supabase = createIsolatedSupabaseClient();
    if (!supabase) return failure;
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: emailDestination("/acceso/confirmar") },
    });
    // Las respuestas específicas de la dirección comparten el mismo aviso público.
    if (error && mailServiceUnavailable(error)) return failure;
    return { ok: true, message: "Si tu cuenta está pendiente de confirmación, recibirás un enlace por correo." };
  } catch {
    return failure;
  }
}

export async function logout(): Promise<string | null> {
  try {
    const supabase = await createSupabaseServerClient({ writable: true });
    if (!supabase) return null;
    const { error } = await supabase.auth.signOut({ scope: "local" });
    return error ? logoutError : null;
  } catch {
    return logoutError;
  }
}
type RecoveryState =
  { status: "idle" } | { status: "error" | "success"; message: string };
export async function requestPasswordRecovery(
  _previous: RecoveryState,
  formData: FormData,
): Promise<RecoveryState> {
  const email = readEmail(formData);
  if (!email)
    return {
      status: "error",
      message: "Introduce un correo electrónico válido.",
    };
  const failure: RecoveryState = {
    status: "error",
    message:
      "No pudimos procesar la solicitud. Inténtalo de nuevo en unos minutos.",
  };
  try {
    const redirectTo = emailDestination("/acceso/nueva-contrasena");
    const supabase = createIsolatedSupabaseClient();
    if (!supabase) return failure;
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
    });
    // Los errores de entrega y los límites por dirección pueden revelar si existe una cuenta.
    if (error && mailServiceUnavailable(error)) return failure;
    return {
      status: "success",
      message:
        "Si existe una cuenta con ese correo, recibirás un enlace para cambiar tu contraseña.",
    };
  } catch {
    return failure;
  }
}
type PasswordResetState = { status: "idle" } | { status: "error" | "new-link"; message: string };
export async function resetPassword(_previous: PasswordResetState, formData: FormData): Promise<PasswordResetState> {
  const tokenHash = formData.get("token_hash");
  const password = formData.get("password");
  const problem = validateNewPassword(formData);
  const invalidLink: PasswordResetState = {
    status: "new-link",
    message: "El enlace no es válido, ha vencido o ya se usó.",
  };
  if (typeof tokenHash !== "string" || !tokenHash || tokenHash.length > 256) return invalidLink;
  if (problem || typeof password !== "string") return { status: "error", message: problem ?? unavailable };
  const failure: PasswordResetState = {
    status: "new-link",
    message: "No pudimos cambiar la contraseña. Solicita otro enlace para volver a intentarlo.",
  };
  try {
    const supabase = createIsolatedSupabaseClient();
    if (!supabase) return { status: "error", message: unavailable };
    const { data, error } = await supabase.auth.verifyOtp({ type: "recovery", token_hash: tokenHash });
    if (error?.name === "AuthRetryableFetchError") return failure;
    if (error || !data.session) return invalidLink;
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError?.code === "weak_password" || updateError?.code === "same_password") {
        return {
          status: "new-link",
          message: "Elige una contraseña más segura y distinta de la anterior. Solicita otro enlace para intentarlo.",
        };
      }
      if (updateError) return failure;
    } finally {
      // Cierra la sesión de recuperación aislada, incluso si falla el cambio.
      await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
    }
  } catch {
    return failure;
  }
  redirect("/acceso?contrasena=actualizada");
}
