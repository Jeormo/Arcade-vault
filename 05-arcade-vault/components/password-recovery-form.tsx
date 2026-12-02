"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { requestPasswordRecovery } from "@/app/(portal)/acceso/actions";
export function PasswordRecoveryForm() {
  const [state, formAction, pending] = useActionState(requestPasswordRecovery, {
    status: "idle",
  });
  const [email, setEmail] = useState("");
  return (
    <div className="flex w-[min(430px,100%)] flex-col gap-5 border-2 border-cyan/53 bg-[#0d0d16f2] px-6.5 py-8 shadow-[0_0_30px_#00f5ff33]">
      <h1 className="font-arcade text-sm leading-relaxed text-ink">
        Recuperar contraseña
      </h1>
      <form action={formAction} noValidate className="flex flex-col gap-4">
        <label className="flex flex-col gap-2 text-sm font-bold text-muted">
          Correo electrónico
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="h-12 border-2 border-cyan/40 bg-bg px-3.5 font-body text-base text-ink focus:border-cyan focus:outline-none"
          />
        </label>
        {state.status === "error" && (
          <p role="alert" className="text-sm text-magenta">
            {state.message}
          </p>
        )}
        {state.status === "success" && (
          <p role="status" className="text-sm text-green">
            {state.message}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="border-2 border-yellow p-4 font-arcade text-[11px] text-yellow enabled:hover:bg-yellow enabled:hover:text-bg disabled:opacity-60"
        >
          {pending ? "ENVIANDO…" : "ENVIAR ENLACE"}
        </button>
      </form>
      <Link
        href="/acceso"
        className="self-center text-sm text-cyan underline hover:text-yellow"
      >
        Volver a iniciar sesión
      </Link>
    </div>
  );
}
