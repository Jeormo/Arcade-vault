import type { Metadata } from "next";
import { Suspense } from "react";
import { FameBoard } from "@/components/fame-board";
import { listGames } from "@/lib/supabase/games";

export const metadata: Metadata = {
  title: "Salón de la Fama · Arcade Vault",
};

async function HallRanking({ searchParams }: Pick<PageProps<"/salon-de-la-fama">, "searchParams">) {
  const [catalog, { juego }] = await Promise.all([listGames(), searchParams]);
  if (!catalog) {
    return <p role="alert" className="text-muted">No se pudo cargar el catálogo. Recarga la página para reintentar.</p>;
  }

  const game = catalog.find((entry) => entry.id === juego) ?? catalog[0];
  if (!game) return <p role="status" className="text-muted">No hay juegos disponibles.</p>;

  return <FameBoard catalog={catalog} game={game} />;
}

export default function HallOfFamePage({ searchParams }: PageProps<"/salon-de-la-fama">) {
  return (
    <main className="mx-auto flex max-w-275 animate-enter flex-col gap-7 px-5 pt-14 pb-24">
      <h1 className="m-0 font-arcade text-[clamp(22px,4.6vw,48px)] leading-[1.2] font-normal text-[#fff8e0] [text-shadow:0_0_10px_#f5ff00,0_0_30px_#f5ff0088,3px_3px_0_#ff006e]">
        SALÓN DE LA FAMA
      </h1>
      <Suspense fallback={<p role="status" className="text-muted">Cargando ranking…</p>}>
        <HallRanking searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
