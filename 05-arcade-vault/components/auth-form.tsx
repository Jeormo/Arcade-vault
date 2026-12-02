"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { authenticate, logout } from "@/app/(portal)/acceso/actions";
export type AuthTab = "login" | "register";
type Tab = AuthTab;
const TABS: { id: Tab; label: string }[] = [
  { id: "login", label: "INICIAR SESIÓN" },
  { id: "register", label: "CREAR CUENTA" },
];
const labelClass = "flex flex-col gap-2 text-sm font-bold text-muted";
const inputClass =
  "h-12 border-2 border-cyan/40 bg-bg px-3.5 font-body text-base text-ink outline-none transition-[box-shadow,border-color] duration-150 focus:border-cyan focus:shadow-[0_0_14px_#00f5ff99,inset_0_0_8px_#00f5ff33] focus-visible:outline-none";
export function AuthForm({ initialTab = "login", passwordUpdated = false }: { initialTab?: AuthTab; passwordUpdated?: boolean }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const isRegister = tab === "register";
  const selectTab = (next: Tab) => {
    setTab(next);
    setError("");
  };
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const formData = new FormData(e.currentTarget);
    setError("");
    startTransition(async () => setError(await authenticate(tab, formData)));
  };
  const playAsGuest = () => {
    setError("");
    startTransition(async () => {
      const message = await logout();
      if (message) setError(message);
      else {
        router.push("/biblioteca");
        router.refresh();
      }
    });
  };
  return (
    <div className="flex w-[min(430px,100%)] flex-col gap-5.5 border-2 border-cyan/53 bg-[#0d0d16f2] px-6.5 py-8 shadow-[0_0_30px_#00f5ff33,inset_0_0_24px_#00f5ff11]">
      <h1 className="m-0 animate-[flicker_5s_infinite] text-center motion-reduce:animate-none motion-reduce:[text-shadow:0_0_6px_#00f5ff,0_0_18px_#00f5ff,0_0_42px_#00f5ff,3px_3px_0_#ff006e] font-arcade text-xl font-normal text-ink">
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
      <form
        id="auth-form"
        role="tabpanel"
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
        <label className={labelClass}>
          Contraseña
          <input
            type="password"
            name="password"
            required
            placeholder="••••••••"
            autoComplete={isRegister ? "new-password" : "current-password"}
            className={inputClass}
          />
        </label>
        {error && (
          <p role="alert" className="m-0 text-sm font-bold text-magenta">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="mt-1 cursor-pointer border-2 border-yellow bg-transparent p-4 font-arcade text-[11px] text-yellow shadow-[0_0_12px_#f5ff0055] hover:bg-yellow hover:text-bg active:translate-y-0.5 active:scale-96"
        >
          {pending ? "ESPERA…" : isRegister ? "CREAR CUENTA" : "ENTRAR"}
        </button>
      </form>
      {!isRegister && (
        <Link
          href="/acceso/recuperar"
          className="self-center text-sm text-cyan underline hover:text-yellow"
        >
          Olvidé mi contraseña
        </Link>
      )}
      <div className="flex flex-col gap-2 border-t border-dashed border-white/13 pt-4 text-center">
        <button
          type="button"
          onClick={playAsGuest}
          disabled={pending}
          className="cursor-pointer border-0 bg-transparent p-0 font-arcade text-[9px] leading-[1.8] text-magenta hover:text-yellow"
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
