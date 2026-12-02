import { Suspense, type ReactNode } from "react";
import { SessionProvider } from "@/components/session-provider";
import { getCurrentUser } from "@/lib/auth";
async function ResolvedSession({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  return <SessionProvider user={user}>{children}</SessionProvider>;
}
export function AuthSession({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <p role="status" className="relative z-1 p-4">
          Cargando sesión…
        </p>
      }
    >
      <ResolvedSession>{children}</ResolvedSession>
    </Suspense>
  );
}
