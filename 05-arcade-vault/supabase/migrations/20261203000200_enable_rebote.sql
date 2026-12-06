update public.games
set title = 'REBOTE',
    description = 'Rompe bloques y supera tantas oleadas como puedas.',
    long_description = 'Dirige la pelota con la pala y gana 10 puntos por bloque. Cada oleada acelera la pelota hasta el doble de su velocidad inicial. La partida termina al perder las tres vidas.',
    controls = '← → o ratón para mover · Arrastra en móvil · P o Esc para pausar',
    ranking_enabled = true
where id = 'arkanoid';
