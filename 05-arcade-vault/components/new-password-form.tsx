"use client";
import Link from "next/link";
import { useActionState } from "react";
import { resetPassword } from "@/app/(portal)/acceso/actions";
const inputClass = "h-12 border-2 border-cyan/40 bg-bg px-3.5 font-body text-base text-ink focus:border-cyan focus:outline-none";
export function NewPasswordForm() {
  const [state, formAction, pending] = useActionState(resetPassword, { status: "idle" });
  function submit(formData: FormData) {
    // El fragmento del enlace se queda en el navegador hasta el POST.
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token_hash");
    formData.set("token_hash", token ?? "");
    formAction(formData);
  }
  return (
    <div className="flex w-[min(430px,100%)] flex-col gap-5 border-2 border-cyan/53 bg-[#0d0d16f2] px-6.5 py-8 shadow-[0_0_30px_#00f5ff33]">
      <h1 className="font-arcade text-sm leading-relaxed text-ink">Nueva contraseña</h1>
      {state.status !== "idle" && <p role="alert" className="text-sm text-magenta">{state.message}</p>}
      {state.status !== "new-link" && (
        <form action={submit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-2 text-sm font-bold text-muted">
            Nueva contraseña
            <input type="password" name="password" autoComplete="new-password" required className={inputClass} />
          </label>
          <label className="flex flex-col gap-2 text-sm font-bold text-muted">
            Confirma la contraseña
            <input type="password" name="confirmation" autoComplete="new-password" required className={inputClass} />
          </label>
          <button type="submit" disabled={pending} className="border-2 border-yellow p-4 font-arcade text-[11px] text-yellow enabled:hover:bg-yellow enabled:hover:text-bg disabled:opacity-60">
            {pending ? "GUARDANDO…" : "CAMBIAR CONTRASEÑA"}
          </button>
        </form>
      )}
      <Link href="/acceso/recuperar" className="self-center text-sm text-cyan underline hover:text-yellow">
        Solicitar otro enlace
      </Link>
    </div>
  );
}
