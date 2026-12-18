"use client";

import Link from "next/link";
import { useActionState } from "react";
import { confirmAccount } from "@/app/(portal)/acceso/actions";
import { ResendConfirmationForm } from "@/components/resend-confirmation-form";

export function ConfirmAccountForm() {
  const [state, formAction, pending] = useActionState(confirmAccount, { status: "idle" });

  function submit(formData: FormData) {
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    formData.set("token_hash", fragment.get("token_hash") ?? "");
    formAction(formData);
  }

  return (
    <div className="flex w-[min(430px,100%)] flex-col gap-5 border-2 border-cyan/53 bg-[#0d0d16f2] px-4 py-6 sm:px-6.5 sm:py-8 shadow-[0_0_30px_#00f5ff33]">
      <h1 className="font-arcade text-xs sm:text-sm leading-relaxed text-ink">Confirmación de cuenta</h1>
      {state.status === "confirmed" && (
        <>
          <p role="status" className="text-green">
            Cuenta confirmada. Ya puedes iniciar sesión con tu correo y contraseña.
          </p>
          {state.cleanupWarning && <p role="alert" className="text-sm text-yellow">{state.cleanupWarning}</p>}
        </>
      )}
      {(state.status === "invalid" || state.status === "error") && (
        <p role="alert" className="text-sm text-magenta">{state.message}</p>
      )}
      {state.status === "invalid" && <ResendConfirmationForm />}
      {(state.status === "idle" || state.status === "error") && (
        <form action={submit} className="flex flex-col gap-4">
          <span className="sr-only" role="status">{pending ? "Procesando solicitud..." : ""}</span>
          <button type="submit" disabled={pending} className="border-2 border-yellow px-2 py-4 font-arcade text-[10px] sm:text-[11px] text-yellow enabled:hover:bg-yellow enabled:hover:text-bg disabled:opacity-60">
            {pending ? "Confirmando…" : "Confirmar cuenta"}
          </button>
        </form>
      )}
      <Link href="/acceso" className="self-center py-3 text-sm text-cyan underline hover:text-yellow">
        Iniciar sesión
      </Link>
    </div>
  );
}
