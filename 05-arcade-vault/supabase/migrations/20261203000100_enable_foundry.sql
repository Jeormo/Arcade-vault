update public.games
set title = 'FUNDICIÓN',
    category = 'Bloques',
    color = '#ffc46b',
    shadow_color = '#ff858f',
    glyph = '▛ ▟',
    description = 'Encaja moldes de distintos tamaños y encadena filas completas.',
    long_description = 'Completa filas en un tablero de 8 × 16. Limpiar varias filas de un golpe o en turnos consecutivos da más puntos. La caída se acelera cada seis filas. La partida termina cuando el siguiente molde no cabe.',
    controls = '← → para mover · ↑ para girar · ↓ para bajar · Espacio para soltar · P para pausar · Botones táctiles en pantalla',
    ranking_enabled = true
where id = 'tetris';
