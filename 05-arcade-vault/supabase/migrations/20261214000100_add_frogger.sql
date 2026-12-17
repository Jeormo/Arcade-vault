insert into public.games (
  id, title, category, color, shadow_color, glyph,
  description, long_description, controls, sort_order, ranking_enabled
) values (
  'frogger', 'FARO A FARO', 'Clásico', '#baff39', '#00c8ff', '◀◆▶',
  'Cruza el puerto y lleva la luz a los faros antes de que se apague.',
  'Guía una chispa entre las grúas del muelle y salta de boya en boya para cruzar la bahía. Enciende los cinco faros para avanzar de nivel. Cuanto antes llegues, más puntos ganas. Tienes tres vidas.',
  'Flechas para saltar una casilla · P o Esc para pausar', 8, true
);
