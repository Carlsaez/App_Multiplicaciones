# Tablas Mágicas 🪄

Aplicación web para aprender las tablas de multiplicar (2 a 10) jugando. Funciona en el móvil, en el iPad y en el ordenador, y se puede instalar como una app aunque es una web (PWA), incluso sin conexión a internet.

La pantalla de inicio permite filtrar los juegos por tipo y continuar el reto diario de 10 aciertos individuales. El nombre es opcional y se puede cambiar en Ajustes. En **Mi progreso** se ven las estrellas de cada tabla, los récords y las operaciones distintas trabajadas.

## Modos de juego

- **Practicar tablas**: elige una tabla y responde 9 preguntas para ganar hasta 3 estrellas.
- **Dragones bebé** permite abrir un huevo al elegir cinco bayas con múltiplos de la tabla indicada.
- **Jardín encantado** propone plantar un número de flores en filas iguales. Se acepta cualquier rectángulo con los dos lados entre 2 y 10.
- **Píxeles mágicos** revela un color del dibujo secreto con cada acierto.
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

Cada aventura completada desbloquea un premio hasta reunir cinco dragones, cinco macetas y cinco dibujos en **Mi progreso**. El álbum se calcula a partir de las aventuras terminadas en este dispositivo.

Tras un error, Numi muestra dos bloques de puntos y propone sumar sus cantidades o contar filas para encontrar un factor. El tiempo de lectura se descuenta en los juegos con reloj. En Parejas se ofrecen pistas en el tablero y en Duelo se espera al final de la ronda. Las sumas de ayuda quedan fuera del historial. Los reintentos en el juego sí cuentan como respuestas.

El progreso (estrellas, récords y qué multiplicaciones cuestan más) se guarda en el propio dispositivo, no hace falta cuenta ni conexión.

## Panel familiar

En **Familia** se puede elegir hoy, los últimos 7 días o los últimos 30 días. Cada intervalo incluye el día en curso según el calendario local. Se compara con los mismos días inmediatamente anteriores.

- Una partida empieza al responder y termina al llegar a los resultados. Se conservan también las partidas a medias. En Parejas se registra cada par de cartas levantado y en Duelo las respuestas de ambos jugadores. Estos dos juegos aparecen en el historial y el recuento de partidas, pero se excluyen del reto y las métricas de práctica individual.
- La precisión divide aciertos entre respuestas, incluidos los reintentos. El panel también indica cuántas operaciones distintas acertó a la primera. Para estudiar la evolución se compara además el primer intento en cada operación que se repita en ambos periodos. La dificultad y el tipo de juego pueden influir en los resultados.
- Por ejemplo, 3 × 7 y 7 × 3 representan la misma operación entre las 45 distintas, y aportan cobertura a las tablas del 3 y del 7. Las respuestas se cuentan una sola vez en el total general. Las partidas anteriores con el factor 1 se conservan en el historial y los totales, pero se excluyen del repaso, del análisis al primer intento y de las tablas activas.
- En el historial se puede desplegar cada partida, consultar errores y acceder a las partidas más antiguas con **Ver todo el historial**.

### Sincronizar el iPad con el móvil

1. En el iPad, abre la aplicación de la forma habitual (desde el icono instalado o desde el mismo navegador donde se juega). Entra en **Familia** con el PIN y pulsa **Activar envío aquí**. Espera a que se confirme el envío. También se incluyen las partidas anteriores que tengan historial detallado.
2. En el móvil, abre [Tablas Mágicas](https://app-multiplicaciones.vercel.app), pulsa **Familia** e introduce el mismo PIN. El panel consulta la nube cada 15 segundos mientras está abierto. El móvil puede solo consultar, sin enviar sus partidas.
3. En **PIN y dispositivos** puedes cambiar el PIN, desvincular el navegador o borrar por separado los datos locales y la copia en la nube. El borrado en la nube desvincula todos los dispositivos. Volver a activar el envío importa de nuevo las partidas locales.

Esta instalación tiene un único perfil familiar. El panel requiere conexión y se bloquea al salir, al pasar a segundo plano o a los 15 minutos. Cinco intentos erróneos en 15 minutos bloquean temporalmente el acceso. El PIN se comprueba en el servidor. El dispositivo de juego solo conserva una autorización de envío, sin permiso de lectura de la nube.

Las partidas se guardan primero en el navegador. Si se juega sin conexión, vuelve a abrir la app con internet para enviar lo pendiente. La nube guarda el historial de partidas, las fechas, los intentos y las respuestas para calcular las métricas. El nombre, los ajustes, las estrellas, los récords y la vista infantil **Mi progreso** se mantienen en cada navegador. Borrar los datos del navegador elimina su vinculación y las partidas aún sin sincronizar.

### Configuración del servidor

La función `api/family.ts` usa un almacén **privado** de Vercel Blob vinculado a producción y un secreto `FAMILY_PIN_HASH` con el verificador inicial en formato `salt:hash` (16 bytes aleatorios en hexadecimal como salt y 32 bytes de salida de scrypt en hexadecimal). El cambio de PIN se persiste en el almacén, por lo que un nuevo despliegue no lo restablece. Nunca uses el prefijo `VITE_` para estos secretos. El servidor de desarrollo de Vite por sí solo sirve el juego local. Para probar el panel hace falta la función de Vercel con variables y almacenamiento privados de prueba.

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

Vercel despliega automáticamente la rama `main` del repositorio de GitHub. El proyecto `app-multiplicaciones` utiliza la configuración de Vite y publica el contenido de `dist/`.

1. Abre [Tablas Mágicas](https://app-multiplicaciones.vercel.app) en **Safari** en el iPad o el iPhone.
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
