"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { authenticate, logout, type AuthResult } from "@/app/(portal)/acceso/actions";
import { ResendConfirmationForm, startConfirmationCooldown } from "@/components/resend-confirmation-form";
import { validateAccess } from "@/lib/auth-input";
import { PasswordField } from "./password-field";
export type AuthTab = "login" | "register";
type Tab = AuthTab;
const TABS: { id: Tab; label: string }[] = [
  { id: "login", label: "INICIAR SESIÓN" },
  { id: "register", label: "CREAR CUENTA" },
];
const labelClass = "flex flex-col gap-2 text-sm font-bold text-muted";
const inputClass =
  "h-12 min-w-0 border-2 border-cyan/40 bg-bg px-3.5 font-body text-base text-ink outline-none transition-[box-shadow,border-color] duration-150 focus:border-cyan focus:shadow-[0_0_14px_#00f5ff99,inset_0_0_8px_#00f5ff33] focus-visible:outline-none";
export function AuthForm({ initialTab = "login", passwordUpdated = false }: { initialTab?: AuthTab; passwordUpdated?: boolean }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [result, setResult] = useState<AuthResult | null>(null);
  const [pending, startTransition] = useTransition();
  const isRegister = tab === "register";
  const selectTab = (next: Tab) => {
    setTab(next);
    setResult(null);
  };
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const formData = new FormData(e.currentTarget);
    const problem = validateAccess(formData, isRegister);
    if (problem) return setResult({ status: "error", message: problem });
    setResult(null);
    startTransition(async () => {
      const response = await authenticate(tab, formData);
      if (tab === "register" && response.status === "confirmation-pending") startConfirmationCooldown();
      setResult(response);
    });
  };
  const playAsGuest = () => {
    setResult(null);
    startTransition(async () => {
      const message = await logout();
      if (message) setResult({ status: "error", message });
      else {
        router.push("/biblioteca");
        router.refresh();
      }
    });
  };
  return (
    <div className="flex w-[min(430px,100%)] flex-col gap-5.5 border-2 border-cyan/53 bg-[#0d0d16f2] px-4 py-6 sm:px-6.5 sm:py-8 shadow-[0_0_30px_#00f5ff33,inset_0_0_24px_#00f5ff11]">
      <h1 className="m-0 animate-[flicker_5s_infinite] text-center motion-reduce:animate-none motion-reduce:[text-shadow:0_0_6px_#00f5ff,0_0_18px_#00f5ff,0_0_42px_#00f5ff,3px_3px_0_#ff006e] font-arcade text-base sm:text-xl font-normal text-ink">
        ARCADE VAULT
      </h1>
      <div
        role="tablist"
        aria-label="Tipo de acceso"
        className="grid grid-cols-2 border-2 border-magenta"
      >
        {TABS.map((t) => {
          const active = t.id === tab;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={t.id}
              tabIndex={active ? 0 : -1}
              onKeyDown={(event) => {
                if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
                event.preventDefault();
                const next = event.key === "Home" ? "login" : event.key === "End" ? "register" : isRegister ? "login" : "register";
                selectTab(next);
                document.getElementById(next)?.focus();
              }}
              aria-selected={active}
              aria-controls="auth-form"
              disabled={pending}
              onClick={() => selectTab(t.id)}
              className={`cursor-pointer border-0 px-1.5 py-3.5 font-arcade text-[9px] ${
                active ? "bg-magenta text-bg" : "bg-transparent text-magenta"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>
      {result?.status === "confirmation-pending" ? (
        <div id="auth-form" role="tabpanel" aria-labelledby={tab} className="flex flex-col gap-4">
          <p role="status" className="text-sm font-bold text-yellow">{result.message}</p>
          <ResendConfirmationForm email={result.email} />
        </div>
      ) : <form
        id="auth-form"
        role="tabpanel" aria-labelledby={tab}
        aria-busy={pending}
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col gap-4"
      >
        {passwordUpdated && !isRegister && (
          <p role="status" className="text-sm text-green">Contraseña actualizada. Ya puedes iniciar sesión.</p>
        )}
        {isRegister && (
          <label className={labelClass}>
            Alias de jugador (hasta 14 caracteres)
            <input
              name="name"
              autoComplete="nickname"
              required
              className={inputClass}
            />
          </label>
        )}
        <label className={labelClass}>
          Correo electrónico
          <input
            name="email"
            type="email"
            autoComplete="username"
            required
            className={inputClass}
          />
        </label>
        <PasswordField key={tab} label="Contraseña" current={!isRegister} />
        {isRegister && <PasswordField label="Confirma la contraseña" confirmation />}
        {result && (
          <p
            role="alert"
            className="m-0 text-sm font-bold text-magenta"
          >
            {result.message}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="mt-1 cursor-pointer border-2 border-yellow bg-transparent p-4 font-arcade text-[11px] text-yellow shadow-[0_0_12px_#f5ff0055] hover:bg-yellow hover:text-bg active:translate-y-0.5 active:scale-96"
        >
          <span role="status">{pending ? "ESPERA…" : isRegister ? "CREAR CUENTA" : "ENTRAR"}</span>
        </button>
      </form>}
      {!isRegister && (
        <Link
          href="/acceso/recuperar"
          className="self-center py-3 text-sm text-cyan underline hover:text-yellow"
        >
          Olvidé mi contraseña
        </Link>
      )}
      <div className="flex flex-col gap-2 border-t border-dashed border-white/13 pt-4 text-center">
        <button
          type="button"
          onClick={playAsGuest}
          disabled={pending}
          className="cursor-pointer min-h-11 border-0 bg-transparent p-0 font-arcade text-[9px] leading-[1.8] text-magenta hover:text-yellow"
        >
          JUGAR COMO INVITADO
        </button>
        <span className="text-[13px] text-[#6f8396]">
          Sin cuenta: tus puntuaciones no entran en el ranking global.
        </span>
      </div>
    </div>
  );
}
