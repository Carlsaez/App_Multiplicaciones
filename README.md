# Tablas Mágicas 🪄

Aplicación web para aprender las tablas de multiplicar (1 a 10) jugando. Funciona en el móvil, en el iPad y en el ordenador, y se puede instalar como una app aunque es una web (PWA), incluso sin conexión a internet.

La pantalla de inicio permite filtrar los juegos por tipo y continuar el reto diario de 10 aciertos individuales. El nombre es opcional y se puede cambiar en Ajustes. En **Mi progreso** se ven las estrellas de cada tabla, los récords y las operaciones distintas trabajadas.

## Modos de juego

- **Practicar tablas**: elige una tabla y responde 10 preguntas para ganar hasta 3 estrellas.
- **Número escondido**: se ve el resultado y un factor, hay que adivinar el que falta.
- **Repaso inteligente**: la app se fija en qué multiplicaciones cuestan más y las repasa con más frecuencia.
- **¿Verdad o mentira?**: se muestra una multiplicación con su resultado y hay que decidir si es correcto, a contrarreloj y con racha.
- **Contrarreloj**: el máximo de aciertos posible en 60 segundos, con récord personal.
- **Parejas**: encuentra cada multiplicación con su resultado en un juego de memoria.
- **Bingo de tablas**: aparece una multiplicación y hay que tocar su resultado en el cartón hasta completarlo.
- **Carrera contra Numi**: cada acierto avanza al jugador; Numi avanza sola a un ritmo fijo según la dificultad elegida.
- **Explota globos** combina multiplicaciones y globos numerados. Hay que pinchar el que contiene el resultado.
- **Cofre del tesoro** propone cuatro llaves con operaciones. Solo una produce el valor del cofre.
- **Salta de número** propone completar una serie de múltiplos de la tabla elegida.
- **Duelo a dos**: pantalla partida para jugar dos personas a la vez, cada una en su mitad; gana quien acierte antes.

El progreso (estrellas, récords y qué multiplicaciones cuestan más) se guarda en el propio dispositivo, no hace falta cuenta ni conexión.

## Panel familiar

En **Familia** se puede elegir hoy, los últimos 7 días o los últimos 30 días. Cada intervalo incluye el día en curso según el calendario local. Se compara con los mismos días inmediatamente anteriores.

- Una partida empieza al responder y termina al llegar a los resultados. Se conservan también las partidas a medias. En Parejas se registra cada par de cartas levantado y en Duelo las respuestas de ambos jugadores. Estos dos juegos aparecen en el historial y el recuento de partidas, pero se excluyen del reto y las métricas de práctica individual.
- La precisión divide aciertos entre respuestas, incluidos los reintentos. Para estudiar la evolución se compara además el primer intento en cada operación que se repita en ambos periodos. La dificultad y el tipo de juego pueden influir en los resultados.
- Por ejemplo, 3 × 7 y 7 × 3 representan la misma operación entre las 55 distintas, y aportan cobertura a las tablas del 3 y del 7. Las respuestas se cuentan una sola vez en el total general.
- En el historial se puede desplegar cada partida, consultar errores y acceder a las partidas más antiguas con **Ver todo el historial**.

El historial detallado comienza al instalar esta versión y se mantienen las estrellas, los récords y los acumulados anteriores. Se guarda un único perfil en el almacenamiento local del navegador. Cambiar el nombre no separa perfiles. Borrar los datos del sitio o restablecer el progreso elimina el historial. No hay sincronización entre dispositivos ni control de acceso al panel.

## Poner la app en marcha

Requiere Node.js instalado. Con eso:

```bash
pnpm install     # instala las dependencias (solo la primera vez)
pnpm dev         # arranca la app en http://localhost:5173
```

Otros comandos útiles:

```bash
pnpm build       # genera la versión final en dist/
pnpm preview     # sirve esa versión final para probarla
pnpm test        # ejecuta las pruebas automáticas
pnpm lint        # revisa el estilo del código
```

## Instalarla en el iPad o el móvil de tu hija

Esta app hay que publicarla en algún sitio accesible desde el iPad (por ejemplo con [Vercel](https://vercel.com) o [Netlify](https://netlify.com), ambos gratuitos: se conecta el repositorio y despliegan automáticamente `pnpm build`). Una vez tengas la dirección web:

1. Abre esa dirección en **Safari** en el iPad o el iPhone (tiene que ser Safari, no Chrome, para que la instalación funcione).
2. Toca el botón de **Compartir** (el cuadrado con la flecha hacia arriba).
3. Elige **«Añadir a pantalla de inicio»**.

A partir de ahí aparece un icono propio en la pantalla de inicio y se abre a pantalla completa, como una app normal, y sigue funcionando sin conexión.

## Estructura del proyecto

```
src/
  lib/         # generación de preguntas, seguimiento de progreso, sonidos (sin dependencias de React)
  hooks/       # useProgress (progreso persistente), useTimer (cuenta atrás)
  components/  # piezas reutilizables: botones, estrellas, teclado, mascota...
  screens/     # una pantalla por cada modo de juego
```
