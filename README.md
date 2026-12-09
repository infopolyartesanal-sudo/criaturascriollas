# Criaturas Criollas

Juego estilo GBA 2D de criaturas argentinas, diseñado por Felipe.

Jugar: https://infopolyartesanal-sudo.github.io/criaturascriollas/ (GitHub Pages)

Antes: https://criaturascriollas.netlify.app

## Cómo está armado

- `plantilla.html`: la página (estilos, pantalla y botones táctiles).
- `js/sprites.js`: motor de pixel-art, personajes, baldosas y edificios.
- `js/datos.js`: los 18 tipos, movimientos, objetos y especies.
- `js/mapas.js`: todos los lugares e historia. Recorrido: Pueblo Tero → Llanura Pampeana → Villa Serrana (Córdoba) → Sierras → Travesía → Valle Fértil (Gimnasio 1, Psíquico) → Talampaya → Valles Calchaquíes → Tafí del Valle (Gimnasio 2, Roca, en la cueva La Salamanca) → Yungas → Calilegua (desvío al norte: Quebrada, Tilcara, Salinas Grandes, Susques) → El Impenetrable → Esteros del Iberá → Villa Camalote → Selva Misionera → Minas de Wanda → Puerto Wanda (Gimnasio 3, Planta) → Caldenal Pampeano → Estepa Patagónica → Bariloche (Gimnasio 4, Hielo) → Bosque Andino → El Bolsón → Línea Sur → Ingeniero Jacobacci → Meseta de Somuncurá → Paraje Somuncurá (Gimnasio 5, Fantasma/Siniestro, a oscuras) → Península Valdés → Puerto Madryn → Costa de Santa Cruz → Río Gallegos → Estrecho de Magallanes → Ushuaia (Gimnasio 6, Agua) → avión (PILOTO) → Catamarca → Valle de Catamarca → Belén → Dunas de Tatón → Fiambalá → Puna de Atacama → Base Ojos del Salado (Gimnasio 7, Fuego, con lava) → Laguna Brava (se cruza en BALSA) → Rodeo → Cueva de los Andes (a oscuras, con derrumbes) → Uspallata → Ascenso al Aconcagua (rocas y hielo que se rompen con el PICO) → Plaza de Mulas (Gimnasio 8, Dragón).
- El viaje sigue la forma de Argentina: Córdoba → San Juan al OESTE, San Juan → Jujuy al NORTE, Jujuy → Chaco al ESTE, Chaco → Iberá BAJANDO, Iberá → Misiones al ESTE, de Misiones a Bariloche se BAJA, de Bariloche a El Bolsón se BAJA de El Bolsón a Somuncurá se va al ESTE y de Somuncurá a Ushuaia se BAJA por la costa (el mar queda al este), y de Ojos del Salado al Aconcagua se BAJA por la cordillera (al final, al OESTE). Las rutas se dibujan siempre "de abajo hacia arriba" y al final de `js/mapas.js` (`girarMapa`) se giran; ahí también se abren los costados de los pueblos (`abrir`, `moverSalidas`).
- Desvíos opcionales (al final de `js/mapas.js`, función `desvio`): Quebrada del Condorito (Sierras), Ruinas de Quilmes (Valles Calchaquíes), Saltos del Moconá (Selva Misionera), Lago Nahuel Huapi (Bosque Andino, con NAHUELITO), Glaciar Perito Moreno (Costa de Santa Cruz) y Campo de Piedra Pómez (Dunas de Tatón). Las grillas salen de `tools/areas.py`.
- Los clanes no dicen qué buscan: dejan adivinanzas que quedan en el CUADERNO DE PISTAS (`cuadernoPistas`).
- Templos de los guardianes (`TEMPLOS` al final de `js/mapas.js`, grillas de `tools/templos.py`): cada clan aparece 3 veces (sospecha → templo → pelea usando al Regi). Una barrera violeta tapa el camino principal hasta ir al templo. Mientras el Regi está encerrado hay anomalías en su región (`filtroAnomalia`, `anomaliaEspecie`, `anomaliaPaso`). Al ganarle a Regiohm vuelven los Regis a sus templos y se pueden atrapar (nv 70).
- `js/dobles.js`: COMBATES DOBLES (el Gimnasio 5 de SOMBRA y sus entrenadores), la pelea contra REGIOHM por turnos con las SEIS criaturas del equipo en el campo, y el combate en equipo (dos amigos contra un clan).
- `js/animacion.js`: animaciones de batalla (criaturas que respiran y flotan, cámara que se mueve, efectos de ataque por tipo, salida de la boleadora, flechas de estadísticas, transición con barras).
- `js/vista3d.js`: VISTA 3D del mapa (piso en perspectiva tipo "modo 7", cielo con montañas, neblina, árboles/casas/personajes parados). Se apaga en MENÚ → OPCIONES.
- `js/multi.js`: salas de hasta 8 jugadores (Supabase Realtime), movimiento suave de los demás jugadores, duelos y combate en equipo contra los clanes.
- Cada pueblo tiene un CEMIC (`crearCentro`), donde curan a las criaturas.
- Gimnasios 1 a 4: el líder lleva 5 criaturas. Gimnasios 5 a 8: 6 criaturas.

## Cómo agregar un lugar nuevo

1. En `js/mapas.js`, dibujá la grilla con letras (una fila por línea, todas del mismo largo):
   `T` árbol · `.` pasto · `,` pasto alto (criaturas salvajes) · `=` camino · `~` agua · `j` juncos · `h` puente · `S` cartel · `F` flores.
   Interiores: `#` pared · `_` piso · `v` piso violeta · `m` alfombra de salida · `g` esfera.
   Selva y cueva: `Y` árbol de selva · `q` tierra colorada · `R` roca · `:` piso de cueva (con `cueva: true` salen criaturas) · `a` amatistas.
   Norte: `-` arena · `u` paja brava (con criaturas) · `C` cerros de colores · `K` cardón.
2. Para rutas nuevas podés usar `tools/gen.py` (genera la grilla). Agregá una entrada en `MAPAS` con `nombre`, `grilla`, `edificios`, `salidas`, `carteles`, `encuentros` y `npcs`.
3. Conectalo: una `salida` es una baldosa que te lleva a otro mapa (`a`, `ax`, `ay`, `dir`). Hace falta una de ida y otra de vuelta.
4. Entrenadores: `entrenadorNPC({...})` pelea una sola vez y recuerda que le ganaste.
5. Criaturas nuevas van en `js/datos.js` (`ESPECIES`), y su dibujo en `img/<id>.png`.
- `js/musica.js`: música original de 8 bits hecha con Web Audio (temas RUTA, BATALLA y GIMNASIO). Se puede apagar desde el menú (MÚSICA: SÍ/NO).
- `js/juego.js`: motor del juego (mundo, diálogos, menús, batallas, evolución, guardado).
- `img/`: dibujos de Felipe pasados a pixel-art (`<id>.png`, opcional `<id>_espalda.png`).
  Si una especie tiene dibujo, el juego usa ese; si no, usa el sprite hecho con figuras.

## Registro de criaturas

- `js/registro.js`: la pantalla del REGISTRO. Cada ficha tiene 5 páginas (DATOS, HÁBITAT, EVOLUCIÓN, HABILIDAD, MOVIMIENTOS) y muestra la rareza con estrellas. Las dos últimas páginas se ven cuando la criatura ya está atrapada.
- `js/registro_insp.js`: la INSPIRACIÓN ARGENTINA de cada criatura (`INSPIRACION`), un texto por especie que Felipe puede cambiar.
- Premios de la Profe Ceibo al abrir el registro: 20, 50, 100 y 150 atrapadas, y al completarlo te da el DIPLOMA y el AMULETO BRILLO (con él, 1 de cada 20 salvajes sale SHINY).

## Fenómenos naturales

- `js/climas.js`: además de SOL, LLUVIA y NIEVE hay 7 fenómenos argentinos: VIENTO ZONDA, SUDESTADA, NIEBLA, VIENTO BLANCO, TORMENTA DE ARENA, TORMENTA ELÉCTRICA y GRANIZO. En la batalla hay uno solo a la vez.
- Son movimientos que enseña el TUTOR y duran 5 turnos: Viento Zonda, Sudestada, Niebla, Viento Blanco, Tormenta de Arena, Tormenta Eléctrica y Granizada.
- Cada lugar puede tener su fenómeno (`FENOMENO_LUGAR`). Se ve mientras caminás por el mapa y al pelear ahí se activa durante toda la batalla.
- Los efectos y los números de cada fenómeno están en la tabla `FENOMENOS`.

## Misiones (historia y opcionales)

- `js/misiones.js`, Menú → MISIONES. ★ = misión de la HISTORIA (obligatoria).
- 6 misiones de la historia, una por clan (1ª vuelta). Al llegar al pueblo el clan arma lío, y hay que seguirlo hasta su escondite, donde están el RECLUTA y el JEFE con su adivinanza:
  - CLAN MENTE: en Villa Serrana te roban una criatura (si tenés CONDORITO, ese) y a Pirucha. Escondite: Quebrada del Condorito.
  - CLAN ALMA: la Luz Mala de Tafí. Escondite: Valles Calchaquíes.
  - CLAN PODER: el lobizón de Villa Camalote. Escondite: Esteros del Iberá.
  - CLAN REALIDAD: el derrumbe de Puerto Wanda. Escondite: Minas de Wanda.
  - CLAN ESPACIO: la lente del Dr. Moreno en Bariloche. Escondite: Lago Nahuel Huapi.
  - CLAN TIEMPO: el reloj de la estación de Jacobacci. Escondite: Línea Sur.
- Son obligatorias porque la puerta del TEMPLO de cada clan no se abre hasta ganarle en el escondite.
- 5 misiones opcionales: fósiles, vasija de Quilmes, criaturas extrañas, pichón perdido y carta a Tilcara.
- El DETECTOR pita cuando hay algo enterrado cerca.
- Premios: criaturas especiales (shiny o con su habilidad oculta) y objetos exclusivos (AMULETO DE LA SUERTE, TERMO DE LA ABUELA). Al terminar todas: MEDALLA DE EXPLORADOR y un CONDORITO shiny.

## Publicar

```
python3 construir.py
```

Arma `index.html` (portal con dos partes), `juego.html` (el juego) y `serie.html` (la serie animada, fuentes en `serie/`) en `dist/`, `docs/` y la raíz. GitHub Pages publica solo al hacer push a `main`.

## Movimientos: NIVEL y TUTOR

Menú → Equipo → criatura → MOVIMIENTOS.
- NIVEL: los movimientos que la criatura (o sus formas anteriores) ya aprendió por nivel. Se vuelven a enseñar gratis.
- TUTOR (también gratis): los que aprendería más adelante por nivel + los extra de la tabla `TUTOR` en `js/datos.js`, que elige Felipe. Formato: `idEspecie: ['idMovimiento', ...]`.

## Multijugador

- `js/multi.js`. Menú → MULTIJUGADOR → CREAR SALA (el dueño elige un SIGNO de 5 tipos y una CLAVE de 10 números) o UNIRSE A SALA (el amigo pone los mismos; el dueño confirma).
- Usa Supabase Realtime (proyecto `criaturas-criollas`, solo canales "broadcast": no hay base de datos). Canal: `cc-<índices de los 5 tipos>-<clave>`.
- Juntos se ven en el mapa (posición cada 0,4 s). Si están a 3 baldosas o menos, aparece PELEAR en el menú.
- Peleas entre amigos (`batallaPvP`): cada uno manda su acción por turno; el azar usa una semilla compartida (`azar()` en juego.js) y el dueño manda el estado al final de cada turno. No gastan energía ni dan experiencia; no se usan objetos.

## Inicio, dificultad, velocidad y 3 partidas (js/inicio.js)

- Al prender el juego se elige una de las 3 PARTIDAS: se puede continuar o borrarla y empezar de nuevo. La partida 1 usa el guardado de siempre.
- Al empezar, la Profe Ceibo pregunta:
  - si sos CHICO o CHICA;
  - el personaje: chicos FELI, LUKAS (morocho, chaqueta azul con cierre negro) o TOBI (morocho alto, remera blanca); chicas SOFI, MILI o CATA, de colores más claritos;
  - el NOMBRE: todos los textos que dicen "Felipe" pasan a decir el nombre elegido;
  - la DIFICULTAD (`DIFICULTADES`):
    - FÁCIL: salvajes al 80% del nivel, entrenadores al 90%, EXP x1,6 y los rivales eligen casi siempre al azar;
    - NORMAL: como siempre;
    - DIFÍCIL: niveles +10 a 12%, EXP x0,75 y los rivales piensan;
    - EXTREMO: niveles +20 a 25%, EXP x0,6 y los rivales buscan noquear y saben cuándo subir el ataque o curarse;
  - las SHINY: difícil (1/400), normal (1/100), fácil (1/20) o TODO EL TIEMPO.
- MENÚ → OPCIONES → VELOCIDAD: x0,5, x1, x1,5, x2, x2,5 o x3. Queda guardada en el navegador y la música no se acelera.
- En el multijugador cada amigo se ve con su personaje, y las peleas con amigos usan la IA normal.

## Mapa general (js/mapa_general.js)

- Se abre desde MENÚ → MAPA (o con el objeto MAPA de la mochila).
- Con las flechas elegís un lugar y a la derecha aparece la ficha de ese lugar:
  - tipo (pueblo, ruta, desvío, templo o Liga) y si ya lo visitaste;
  - el gimnasio del lugar y si lo ganaste;
  - guardianes y misiones de a dos;
  - misiones en curso;
  - criaturas atrapadas sobre el total, y las que faltan (las que no viste salen como ???).
- Marcas en el mapa:
  - puntos claros: lugares visitados; puntos grises: sin visitar;
  - rombos: desvíos y lugares secretos; triángulos: templos;
  - círculo dorado o rojo: gimnasio ganado o sin ganar; estrella: la Liga;
  - puntito verde que titila: faltan criaturas por atrapar; "!" amarillo: misión en curso.
- Los lugares visitados se guardan en `S.flags.visitados`. En las partidas viejas se calculan a partir de los entrenadores a los que ya les ganaste.

## Más multijugador (js/multi2.js)

- MENÚ → MULTIJUGADOR, con la sala abierta:
  - INTERCAMBIAR: con un amigo al lado. Cada uno elige una criatura y los dos tienen que aceptar.
  - IR CON UN AMIGO: aparecés al lado de un amigo, esté donde esté.
  - TORNEO: lo arma el dueño de la sala. Es de eliminación, con cruces al azar y pase directo si son impares. El campeón gana la COPA CRIOLLA.
- EXPLORAR JUNTOS: con un amigo a 8 baldosas o menos, +25% de EXP y 1 de cada 40 salvajes es SHINY.
- EVENTOS (solo en multijugador): con 2 o más jugadores en la sala, el dueño llama un EVENTO a los 2 minutos y después cada 6. Aparece un GUARDIÁN gigante al azar que dura 10 minutos y se enfrenta de a dos: PAMPADÓN en la Llanura Pampeana, YAGUARABÁ en la Selva Misionera, GLACIORKA en el Estrecho de Magallanes o ANDIDÓN en el Ascenso al Aconcagua. Tiene 4 veces más vida y una escolta, y de premio da una cría shiny y una Boleadora Maestra. Todos ven el aviso, y en MULTIJUGADOR aparece IR AL EVENTO. Jugando solo, los guardianes no aparecen.
- MISIONES DE A DOS: pares de estatuas que hay que tocar con menos de 10 segundos de diferencia. Están en el Jardín de la Mansión (gárgolas), el Glaciar Perito Moreno y las Ruinas de Quilmes.

## Balsa y pico

- BALSA: la regala MAREA al ganar la 6ª insignia. Con ella el agua (`~`) se puede cruzar: Felipe se sube solo al caminar hacia el agua. Es obligatoria en la SALINA INUNDADA de la Ruta 21 y en la LAGUNA BRAVA.
- PICO: lo regala CENIZA al ganar la 7ª insignia. Rompe las baldosas `X` (roca, queda arena), `Z` (bloque de hielo, queda nieve) y `O` (roca de cueva, queda piso de cueva): ponerse enfrente y apretar A. Lo roto se guarda en `S.flags.rocas`.
- Las partidas viejas reciben la balsa y el pico al cargar si ya tienen esas insignias.
