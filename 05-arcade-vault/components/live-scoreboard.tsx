import { formatDate, formatScore } from "@/lib/scores";
import { listRecentScores } from "@/lib/supabase/scores";

export async function LiveScoreboard() {
  const scores = await listRecentScores();

  return (
    <section aria-labelledby="recent-title" className="border-2 border-magenta/53 bg-[#0b0b13ee] shadow-[0_0_24px_#ff006e22]">
      <h2 id="recent-title" className="m-0 border-b-2 border-magenta/33 px-4.5 py-4 font-arcade text-xs font-normal text-magenta [text-shadow:0_0_8px_#ff006e]">
        PUNTUACIONES RECIENTES
      </h2>
      {scores === null ? (
        <p role="alert" className="m-0 px-4.5 py-4 text-muted">No se pudieron cargar las puntuaciones. Recarga la página para reintentar.</p>
      ) : scores.length === 0 ? (
        <p role="status" className="m-0 px-4.5 py-4 text-muted">Todavía no hay puntuaciones publicadas.</p>
      ) : (
        <ul className="m-0 list-none p-0">
          {scores.map((score, index) => (
            <li key={index} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5 border-b border-white/4 px-4.5 py-2.75">
              <span className="flex min-w-0 flex-col gap-0.75">
                <span className="truncate font-bold text-ink">{score.display_name}</span>
                <span className="text-xs font-bold text-cyan">{score.game_title}</span>
              </span>
              <span className="flex flex-col items-end gap-1">
                <span className="font-arcade text-[11px] text-yellow">{formatScore(score.score)}</span>
                <time dateTime={score.achieved_at} className="text-xs text-dim">{formatDate(score.achieved_at)}</time>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
