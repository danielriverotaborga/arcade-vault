create table public.games (
  id       text primary key,
  title    text not null,
  short    text not null,
  long     text not null,
  cat      text not null check (cat in ('ARCADE','PUZZLE','SHOOTER','VERSUS')),
  cover    text not null,
  color    text not null check (color in ('cyan','magenta','yellow','green')),
  position int  not null unique,
  playable boolean not null default false
);

create table public.scores (
  id         bigint generated always as identity primary key,
  game_id    text not null references public.games(id),
  name       text not null check (name = btrim(name) and char_length(name) between 1 and 10),
  score      int  not null check (score > 0 and score <= 1000000),
  created_at timestamptz not null default now()
);

create index on public.scores (game_id, score desc, created_at);

create view public.games_with_stats
with (security_invoker = true) as
select
  g.*,
  coalesce(max(s.score), 0) as best,
  count(s.id) as plays
from public.games g
left join public.scores s on s.game_id = g.id
group by g.id;

alter table public.games enable row level security;
alter table public.scores enable row level security;

create policy "games_select_public" on public.games
  for select to anon, authenticated using (true);

create policy "scores_select_public" on public.scores
  for select to anon, authenticated using (true);

create policy "scores_insert_playable" on public.scores
  for insert to anon
  with check (
    exists (select 1 from public.games g where g.id = game_id and g.playable)
  );

revoke all on public.games, public.scores, public.games_with_stats from anon, authenticated;
grant select on public.games, public.scores, public.games_with_stats to anon, authenticated;
grant insert (game_id, name, score) on public.scores to anon;

insert into public.games (position, id, title, short, long, cat, cover, color, playable) values
  (1, 'bloque-buster', 'BLOQUE BUSTER', 'Rebota la pelota y destruye muros de neón.',
   'Pilota una nave-paleta y rebota un núcleo de plasma para pulverizar muros de bloques cromáticos. Cada nivel reorganiza la grilla en patrones imposibles. ¿Hasta dónde llegará tu racha?',
   'ARCADE', 'cover-bricks', 'cyan', false),
  (2, 'caida', 'CAÍDA', 'Encaja las piezas antes de que el techo te aplaste.',
   'Piezas geométricas descienden desde la oscuridad. Rótalas, encástralas y limpia líneas para sobrevivir. La velocidad aumenta sin piedad cada 10 líneas.',
   'PUZZLE', 'cover-tetro', 'magenta', false),
  (3, 'serpentina', 'SERPENTINA', 'Crece sin morder tu propia cola.',
   'Una serpiente de luz recorre la grilla buscando núcleos magenta. Cada bocado la alarga y la hace más veloz. Un movimiento en falso y se devora a sí misma.',
   'ARCADE', 'cover-snake', 'green', false),
  (4, 'gloton', 'GLOTÓN', 'Devora puntos y escapa de los fantasmas.',
   'Un círculo glotón patrulla un laberinto coleccionando puntos luminosos. Cuatro espectros lo persiguen, pero cada cierto tiempo aparece una píldora que invierte los papeles.',
   'ARCADE', 'cover-glot', 'yellow', false),
  (5, 'invasores', 'INVASORES', 'Defiende el planeta de filas alienígenas.',
   'Olas de pixeles hostiles descienden formación tras formación. Mueve tu cañón en horizontal y abre fuego con precisión, antes de que toquen la superficie.',
   'SHOOTER', 'cover-invaders', 'green', false),
  (6, 'rocas', 'ROCAS', 'Pulveriza asteroides en gravedad cero.',
   'Tu nave triangular flota en vacío absoluto. Dispara y rota para dividir rocas en fragmentos cada vez más pequeños. Cuidado con los OVNIs en el horizonte.',
   'SHOOTER', 'cover-rocas', 'yellow', false),
  (7, 'ranaria', 'RANARIA', 'Cruza la autopista de pixeles.',
   'Salta entre carriles de coches a toda velocidad y troncos a la deriva en el río. Llega a los nenúfares antes de que se acabe el tiempo.',
   'ARCADE', 'cover-rana', 'green', false),
  (8, 'duelo-pixel', 'DUELO PIXEL', 'Dos paletas. Una pelota. Reflejos máximos.',
   'El duelo más puro: dos paletas verticales se enfrentan por rebotar una pelota luminosa. Modo solitario contra la CPU o partida local a dos jugadores.',
   'VERSUS', 'cover-duelo', 'cyan', false),
  (9, 'asteroids', 'ASTEROIDS', 'Rota, propulsa y parte rocas a tiros.',
   'Tu nave vectorial deriva por un espacio sin bordes: sales por un lado y vuelves por el otro. Cada roca se parte en dos más pequeñas y veloces. Limpia el campo para subir de nivel y atrapa el 3x para disparar en triple.',
   'SHOOTER', 'cover-asteroids', 'cyan', true);
