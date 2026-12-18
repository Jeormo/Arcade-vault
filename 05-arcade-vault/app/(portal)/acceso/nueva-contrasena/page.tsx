import type { Metadata } from "next";
import { Suspense } from "react";
import { NewPasswordForm } from "@/components/new-password-form";
export const metadata: Metadata = {
  title: "Nueva contraseña · Arcade Vault",
  referrer: "no-referrer",
  robots: { index: false },
};
export default function NewPasswordPage() {
  return (
    <main className="grid min-h-[calc(100vh-70px)] grid-cols-1 animate-enter place-items-center px-4 py-10">
      <Suspense fallback={<p role="status">Cargando formulario…</p>}>
        <NewPasswordForm />
      </Suspense>
    </main>
  );
}
