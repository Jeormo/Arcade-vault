"use server";
import { redirect } from "next/navigation";
import { normalizeAlias, readCredentials, readEmail } from "@/lib/auth-input";
import { createSupabaseRecoveryClient, createSupabaseServerClient } from "@/lib/supabase/server";
const unavailable =
  "El servicio de acceso no está disponible. Inténtalo de nuevo.";
const logoutError = "No se pudo cerrar la sesión. Inténtalo de nuevo.";
export async function authenticate(
  mode: "login" | "register",
  formData: FormData,
): Promise<string> {
  if (mode !== "login" && mode !== "register") return unavailable;
  const credentials = readCredentials(formData);
  if (!credentials) return "Introduce un correo válido y tu contraseña.";
  const alias = normalizeAlias(formData.get("name"));
  if (mode === "register" && !alias)
    return "Introduce un alias de entre 1 y 14 caracteres.";
  try {
    const supabase = await createSupabaseServerClient({ writable: true });
    if (!supabase) return unavailable;
    if (mode === "register") {
      const { data, error } = await supabase.auth.signUp({
        ...credentials,
        options: { data: { display_name: alias } },
      });
      if (error?.code === "weak_password") {
        return "La contraseña no cumple los requisitos de seguridad. Elige una contraseña más segura.";
      }
      if (error || !data.session)
        return "No se pudo crear la cuenta con esos datos.";
    } else {
      const { error } = await supabase.auth.signInWithPassword(credentials);
      if (error)
        return "No se pudo iniciar sesión con ese correo y contraseña.";
    }
  } catch {
    return unavailable;
  }
  redirect("/biblioteca");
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
    const origin = new URL(process.env.APP_URL ?? "");
    if (origin.protocol !== "http:" && origin.protocol !== "https:")
      return failure;
    const redirectTo = new URL("/acceso/nueva-contrasena", origin.origin).href;
    const supabase = createSupabaseRecoveryClient();
    if (!supabase) return failure;
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
    });
    // Los errores de entrega y los límites por dirección pueden revelar si existe una cuenta.
    if (
      error &&
      (error.name === "AuthRetryableFetchError" ||
        error.code === "over_request_rate_limit" ||
        error.code === "email_provider_disabled" ||
        error.status === 401)
    )
      return failure;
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
  const confirmation = formData.get("confirmation");
  const invalidLink: PasswordResetState = {
    status: "new-link",
    message: "El enlace no es válido, ha vencido o ya se usó.",
  };
  if (typeof tokenHash !== "string" || !tokenHash || tokenHash.length > 256) return invalidLink;
  if (typeof password !== "string" || !password || password !== confirmation) {
    return { status: "error", message: "Introduce la misma contraseña en ambos campos." };
  }
  const failure: PasswordResetState = {
    status: "new-link",
    message: "No pudimos cambiar la contraseña. Solicita otro enlace para volver a intentarlo.",
  };
  try {
    const supabase = createSupabaseRecoveryClient();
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
