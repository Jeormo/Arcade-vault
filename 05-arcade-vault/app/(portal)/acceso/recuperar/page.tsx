import type { Metadata } from "next";
import { PasswordRecoveryForm } from "@/components/password-recovery-form";
export const metadata: Metadata = {
  title: "Recuperar contraseña · Arcade Vault",
};
export default function PasswordRecoveryPage() {
  return (
    <main className="grid min-h-[calc(100vh-70px)] grid-cols-1 animate-enter place-items-center px-4 py-10">
      <PasswordRecoveryForm />
    </main>
  );
}
