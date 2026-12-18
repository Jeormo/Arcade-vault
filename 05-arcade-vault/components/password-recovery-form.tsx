"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { requestPasswordRecovery } from "@/app/(portal)/acceso/actions";
import { readEmail } from "@/lib/auth-input";
export function PasswordRecoveryForm() {
  const [state, formAction, pending] = useActionState(requestPasswordRecovery, {
    status: "idle",
  });
  const [email, setEmail] = useState("");
  const [invalid, setInvalid] = useState(false);
  return (
    <div className="flex w-[min(430px,100%)] flex-col gap-5 border-2 border-cyan/53 bg-[#0d0d16f2] px-4 py-6 sm:px-6.5 sm:py-8 shadow-[0_0_30px_#00f5ff33]">
      <h1 className="font-arcade text-xs sm:text-sm leading-relaxed text-ink">
        Recuperar contraseña
      </h1>
      <form action={formAction} noValidate onSubmit={(event) => {
        const valid = readEmail(new FormData(event.currentTarget));
        if (pending || !valid) event.preventDefault();
        setInvalid(!valid);
      }} className="flex flex-col gap-4">
        <label className="flex flex-col gap-2 text-sm font-bold text-muted">
          Correo electrónico
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="h-12 min-w-0 border-2 border-cyan/40 bg-bg px-3.5 font-body text-base text-ink focus:border-cyan focus:outline-none"
          />
        </label>
        {invalid && <p role="alert" className="text-sm text-magenta">Introduce un correo electrónico válido.</p>}
        {!invalid && !pending && state.status === "error" && (
          <p role="alert" className="text-sm text-magenta">
            {state.message}
          </p>
        )}
        {!invalid && !pending && state.status === "success" && (
          <p role="status" className="text-sm text-green">
            {state.message}
          </p>
        )}
        <span className="sr-only" role="status">{pending ? "Procesando solicitud..." : ""}</span>
        <button
          type="submit"
          disabled={pending}
          className="border-2 border-yellow px-2 py-4 font-arcade text-[10px] sm:text-[11px] text-yellow enabled:hover:bg-yellow enabled:hover:text-bg disabled:opacity-60"
        >
          {pending ? "ENVIANDO…" : "ENVIAR ENLACE"}
        </button>
      </form>
      <Link
        href="/acceso"
        className="self-center py-3 text-sm text-cyan underline hover:text-yellow"
      >
        Volver a iniciar sesión
      </Link>
    </div>
  );
}
