-- SPEC 07: nueva entrada jugable `tetris` (posición 10). No toca `caida`.
insert into public.games (position, id, title, short, long, cat, cover, color, playable)
values (10, 'tetris', 'TETRIS', 'Encaja las piezas y limpia líneas.',
        'Piezas de siete formas clásicas y una tuerca hueca caen sobre un tablero de 10×20. Muévelas, rótalas y complétalas en líneas para sumar puntos. Cada 10 líneas sube el nivel y la caída se acelera.',
        'PUZZLE', 'cover-tetris', 'magenta', true);
