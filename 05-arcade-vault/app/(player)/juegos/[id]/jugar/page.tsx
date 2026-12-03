import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PlayerFrame } from "@/components/player-frame";
import { findGame } from "@/lib/supabase/games";

export default function PlayerPage({ params }: PageProps<"/juegos/[id]/jugar">) {
  return (
    <Suspense fallback={<p role="status" className="p-5">Cargando juego…</p>}>
      <PlayerGame params={params} />
    </Suspense>
  );
}

async function PlayerGame({ params }: Pick<PageProps<"/juegos/[id]/jugar">, "params">) {
  const { id } = await params;
  const game = await findGame(id);
  if (game === null) notFound();
  if (!game) {
    return <p role="alert" className="p-5">No se pudo cargar el juego. Recarga la página para reintentar.</p>;
  }

  return <PlayerFrame game={game} />;
}
