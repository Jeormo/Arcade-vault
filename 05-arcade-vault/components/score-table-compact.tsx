import type { CSSProperties } from "react";
import { MEDAL_COLORS } from "@/components/game-style";
import type { GameId } from "@/lib/games";
import { formatDate, formatRank, formatScore } from "@/lib/scores";
import { listGameRanking, readPersonalScore } from "@/lib/supabase/scores";
/** Top 10 de un juego en formato compacto (panel lateral del detalle). */
export async function ScoreTableCompact({ gameId }: { gameId: GameId }) {
  const [rows, { score: personal }] = await Promise.all([
    listGameRanking(gameId),
    readPersonalScore(gameId),
  ]);
  return (
    <aside className="flex flex-col gap-3.5 border-2 border-magenta/53 bg-[#0e0e17] p-5.5 shadow-[0_0_20px_#ff006e22]">
      <h2 className="m-0 mb-1.5 font-arcade text-xs font-normal text-magenta [text-shadow:0_0_8px_#ff006e]">
        MEJORES PUNTUACIONES
      </h2>
      {rows === null ? (
        <p role="alert" className="m-0 text-muted">No se pudo cargar el ranking. Recarga la página para reintentar.</p>
      ) : rows.length === 0 ? (
        <p role="status" className="m-0 text-muted">Todavía no hay puntuaciones publicadas para este juego.</p>
      ) : (
        <ol className="m-0 flex list-none flex-col gap-3.5 p-0">
          {rows.map((r, i) => {
            const medal = MEDAL_COLORS[i];
            const isUser = r.rank === personal?.rank &&
              r.achieved_at === personal.achieved_at && r.score === personal.score;
            const style = {
              "--rank": medal ?? "var(--color-dim)",
              "--name": isUser
                ? "var(--color-green)"
                : (medal ?? "var(--color-text)"),
              animationDelay: `${i * 0.06}s`,
            } as CSSProperties;
            return (
              <li
                key={r.rank}
                style={style}
                className="grid animate-[row_0.4s_both] grid-cols-[40px_1fr_auto] items-baseline gap-2.5 border-b border-dashed border-white/8 py-2"
              >
                <span className="font-arcade text-[10px] text-(--rank)">
                  {formatRank(r.rank)}
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate font-bold text-(--name)">
                    {r.display_name}
                  </span>
                  <span className="text-xs text-[#6f8396]">
                    {formatDate(r.achieved_at)}
                  </span>
                </span>
                <span className="font-arcade text-[10px] text-ink">
                  {formatScore(r.score)}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </aside>
  );
}
