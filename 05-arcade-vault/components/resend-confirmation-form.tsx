"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { resendConfirmation } from "@/app/(portal)/acceso/actions";
import { readEmail } from "@/lib/auth-input";

const storageKey = "av_confirmation_resend_after";
let retryAt = 0;

function secondsRemaining() {
  let deadline = retryAt;
  try {
    const saved = Number(sessionStorage.getItem(storageKey));
    if (Number.isFinite(saved)) deadline = Math.max(deadline, saved);
  } catch { /* El temporizador en memoria también funciona sin almacenamiento. */ }
  return Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
}

export function startConfirmationCooldown() {
  retryAt = Date.now() + 60_000;
  try {
    sessionStorage.setItem(storageKey, String(retryAt));
  } catch { /* Se conserva el plazo en memoria. */ }
}

export function ResendConfirmationForm({ email }: { email?: string }) {
  const [seconds, setSeconds] = useState(secondsRemaining);
  const [result, setResult] = useState<Awaited<ReturnType<typeof resendConfirmation>> | null>(null);
  const [pending, startTransition] = useTransition();
  const waiting = seconds > 0;
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setInterval(() => setSeconds(secondsRemaining()), 250);
    return () => window.clearInterval(timer);
  }, [waiting]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || secondsRemaining() > 0) return;
    const data = new FormData(event.currentTarget);
    if (!readEmail(data)) {
      setResult({ ok: false, message: "Introduce un correo electrónico válido." });
      return;
    }
    startConfirmationCooldown();
    setSeconds(secondsRemaining());
    setResult(null);
    startTransition(async () => {
      try {
        setResult(await resendConfirmation(data));
      } catch {
        setResult({ ok: false, message: "No se pudo conectar. Inténtalo más tarde." });
      }
    });
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3">
      {email ? <input type="hidden" name="email" value={email} /> : (
        <label className="flex flex-col gap-2 text-sm font-bold text-muted">
          Correo electrónico de la cuenta
          <input required type="email" name="email" autoComplete="email" className="h-12 min-w-0 border-2 border-cyan/40 bg-bg px-3.5 text-base text-ink focus:border-cyan" />
        </label>
      )}
      <span className="sr-only" role="status">{pending ? "Procesando solicitud..." : ""}</span>
      <button type="submit" disabled={pending || waiting} className="border-2 border-cyan p-3 text-sm font-bold text-cyan disabled:opacity-60">
        {pending ? "Enviando…" : waiting ? `Reenviar confirmación en ${seconds} s` : "Reenviar confirmación"}
      </button>
      {result && <p role={result.ok ? "status" : "alert"} className={result.ok ? "text-sm text-green" : "text-sm text-magenta"}>{result.message}</p>}
    </form>
  );
}
