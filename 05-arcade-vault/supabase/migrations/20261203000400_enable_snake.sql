update public.games
set description = 'Come fruta, crece y esquiva las paredes y tu propio cuerpo.',
    long_description = 'Cada fruta suma 10 puntos y alarga la serpiente. Cada cinco frutas subes de nivel y aceleras hasta alcanzar la velocidad máxima. La partida termina si chocas con una pared o con tu cuerpo, o si llenas el tablero.',
    controls = 'Flechas o cruceta táctil para girar · P o Esc para pausar',
    ranking_enabled = true
where id = 'snake';
