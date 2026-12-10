insert into public.games (
  id, title, category, color, shadow_color, glyph,
  description, long_description, controls, sort_order, ranking_enabled
) values (
  'cambio-de-agujas', 'CAMBIO DE AGUJAS', 'Puzle', '#80ffae', '#61edff', '⑂',
  'Cambia las agujas y guía cada tren al andén de su símbolo.',
  'Dirige veinte trenes en un horario cada vez más apretado. Cada llegada correcta suma 100 puntos, o 125 si continúas una racha. Equivocarte de andén rompe la racha.',
  '1, 2 y 3 o toca la aguja para cambiar de vía · P o Esc para pausar', 7, true
);
