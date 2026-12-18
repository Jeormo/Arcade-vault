"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { validateNewPassword } from "@/lib/auth-input";
import { PasswordField } from "./password-field";
import { resetPassword } from "@/app/(portal)/acceso/actions";
export function NewPasswordForm() {
  const [problem, setProblem] = useState<string | null>(null);
  const [state, formAction, pending] = useActionState(resetPassword, { status: "idle" });
  function submit(formData: FormData) {
    // El fragmento del enlace se queda en el navegador hasta el POST.
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token_hash");
    formData.set("token_hash", token ?? "");
    formAction(formData);
  }
  return (
    <div className="flex w-[min(430px,100%)] flex-col gap-5 border-2 border-cyan/53 bg-[#0d0d16f2] px-4 py-6 sm:px-6.5 sm:py-8 shadow-[0_0_30px_#00f5ff33]">
      <h1 className="font-arcade text-xs sm:text-sm leading-relaxed text-ink">Nueva contraseña</h1>
      {problem ? <p role="alert" className="text-sm text-magenta">{problem}</p> :
        state.status !== "idle" && <p role="alert" className="text-sm text-magenta">{state.message}</p>}
      {state.status !== "new-link" && (
        <form action={submit} noValidate onSubmit={(event) => {
          const error = validateNewPassword(new FormData(event.currentTarget));
          if (pending || error) event.preventDefault();
          setProblem(error);
        }} className="flex flex-col gap-4">
          <PasswordField label="Nueva contraseña" />
          <PasswordField label="Confirma la contraseña" confirmation />
          <span className="sr-only" role="status">{pending ? "Procesando solicitud..." : ""}</span>
          <button type="submit" disabled={pending} className="border-2 border-yellow px-2 py-4 font-arcade text-[10px] sm:text-[11px] text-yellow enabled:hover:bg-yellow enabled:hover:text-bg disabled:opacity-60">
            {pending ? "GUARDANDO…" : "CAMBIAR CONTRASEÑA"}
          </button>
        </form>
      )}
      <Link href="/acceso/recuperar" className="self-center py-3 text-sm text-cyan underline hover:text-yellow">
        Solicitar otro enlace
      </Link>
    </div>
  );
}
