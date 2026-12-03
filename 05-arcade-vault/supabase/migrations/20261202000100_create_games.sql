create table public.games (
  id text primary key,
  title text not null,
  category text not null,
  color text not null,
  shadow_color text not null,
  glyph text not null,
  description text not null,
  long_description text not null,
  controls text not null,
  sort_order integer not null unique check (sort_order > 0),
  ranking_enabled boolean not null default false
);

alter table public.games enable row level security;
revoke all on table public.games from public, anon, authenticated;
grant select on table public.games to anon, authenticated;
create policy games_public_read on public.games
  for select to anon, authenticated using (true);

insert into public.games (
  id, title, category, color, shadow_color, glyph,
  description, long_description, controls, sort_order, ranking_enabled
) values
  ('arkanoid', 'ARKANOID', 'Bloques', '#00f5ff', '#ff006e', '▀▄●',
   'Destruye cada ladrillo con tu nave y una bola de energía.',
   'Controla la nave Vaus y rebota la bola de energía contra el muro de ladrillos. Cada nivel acelera el ritmo y reduce tu margen de error. Rompe todos los bloques sin dejar caer la bola.',
   'Ratón, toque o ← → para mover · Espacio o clic para lanzar · P para pausar', 1, false),
  ('snake', 'SNAKE', 'Clásico', '#39ff88', '#f5ff00', '■■■●',
   'Come, crece y no muerdas tu propia cola.',
   'Guía a la serpiente por la rejilla y devora cada bit de energía para crecer. Cada cinco bocados subes de nivel y la velocidad aumenta. Un choque contra la pared o contra ti mismo te cuesta una vida.',
   'Flechas o WASD · Desliza en móvil · P para pausar', 2, false),
  ('tetris', 'TETRIS', 'Puzle', '#ff006e', '#00f5ff', '▙▟',
   'Encaja las piezas que caen y limpia líneas sin parar.',
   'Gira y coloca los tetrominós antes de que toquen el techo. Completa líneas horizontales para eliminarlas y suma puntos. Cuantas más líneas a la vez, mayor la recompensa.',
   'Flechas para mover · ↑ para girar · Espacio para caída rápida', 3, false),
  ('pacman', 'PAC-MAN', 'Laberinto', '#f5ff00', '#ff006e', '◖···',
   'Recorre el laberinto, come puntos y esquiva fantasmas.',
   'Come todos los puntos del laberinto mientras cuatro fantasmas te persiguen. Las píldoras de poder invierten la caza durante unos segundos. Despeja el tablero para pasar de nivel.',
   'Flechas o WASD para moverte', 4, false),
  ('invaders', 'SPACE INVADERS', 'Disparos', '#b26bff', '#00f5ff', '▚▞',
   'Defiende la Tierra de oleadas de invasores alienígenas.',
   'Las filas de invasores descienden cada vez más rápido. Dispara desde tu cañón y cúbrete tras los búnkeres antes de que lleguen al suelo. Atento al platillo misterioso: vale puntos extra.',
   '← → para mover · Espacio para disparar', 5, false),
  ('asteroids', 'ASTEROIDS', 'Disparos', '#ff8a00', '#00f5ff', '◇ △',
   'Pilota tu nave y pulveriza rocas en el espacio profundo.',
   'Gira, acelera y dispara para fragmentar los asteroides. Recoge potenciadores para conseguir disparo triple, un escudo temporal o una vida extra.',
   '← → para girar · ↑ para acelerar · Espacio para disparar · Botones en pantalla para jugar con el tacto', 6, true);
