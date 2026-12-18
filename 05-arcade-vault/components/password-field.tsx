"use client";

import { useId, useState } from "react";
import { passwordHint } from "@/lib/auth-input";

export function PasswordField({
  label, confirmation = false, current = false,
}: {
  label: string;
  confirmation?: boolean;
  current?: boolean;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const action = visible ? "Ocultar" : "Mostrar";
  const showHint = !current && !confirmation;
  return (
    <div className="flex min-w-0 flex-col gap-2 text-sm font-bold text-muted">
      <label htmlFor={id}>{label}</label>
      <div className="flex h-12 border-2 border-cyan/40 bg-bg focus-within:border-cyan focus-within:shadow-[0_0_14px_#00f5ff66]">
        <input
          id={id}
          aria-describedby={showHint ? id + "-hint" : undefined}
          name={confirmation ? "confirmation" : "password"}
          type={visible ? "text" : "password"}
          autoComplete={current ? "current-password" : "new-password"}
          required
          className="min-w-0 flex-1 px-3 text-base text-ink outline-none"
        />
        <button
          type="button"
          aria-controls={id}
          aria-label={action + (confirmation ? " confirmación de contraseña" : " contraseña")}
          onClick={() => setVisible(!visible)}
          className="cursor-pointer border-l border-cyan/40 px-3 text-cyan hover:text-yellow focus-visible:outline-2 focus-visible:outline-yellow"
        >
          {action}
        </button>
      </div>
      {showHint && <span id={id + "-hint"} className="text-sm text-cyan">{passwordHint}</span>}
    </div>
  );
}
