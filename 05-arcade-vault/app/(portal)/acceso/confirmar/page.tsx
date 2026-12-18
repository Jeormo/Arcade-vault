import type { Metadata } from "next";
import { Suspense } from "react";
import { ConfirmAccountForm } from "@/components/confirm-account-form";

export const metadata: Metadata = {
  title: "Confirmar cuenta · Arcade Vault",
  referrer: "no-referrer",
  robots: { index: false },
};

export default function ConfirmAccountPage() {
  return (
    <main className="grid min-h-[calc(100vh-70px)] grid-cols-1 animate-enter place-items-center px-4 py-10">
      <Suspense fallback={<p role="status">Cargando formulario…</p>}>
        <ConfirmAccountForm />
      </Suspense>
    </main>
  );
}
