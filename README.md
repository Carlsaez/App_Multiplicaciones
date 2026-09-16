# Tablas Mágicas 🪄

Aplicación web para aprender las tablas de multiplicar (1 a 10) jugando. Funciona en el móvil, en el iPad y en el ordenador, y se puede instalar como una app aunque es una web (PWA), incluso sin conexión a internet.

## Modos de juego

- **Practicar tablas**: elige una tabla y responde 10 preguntas para ganar hasta 3 estrellas.
- **Contrarreloj**: el máximo de aciertos posible en 60 segundos, con récord personal.
- **Parejas**: encuentra cada multiplicación con su resultado en un juego de memoria.
- **Repaso inteligente**: la app se fija en qué multiplicaciones cuestan más y las repasa con más frecuencia.

El progreso (estrellas, récords y qué multiplicaciones cuestan más) se guarda en el propio dispositivo, no hace falta cuenta ni conexión.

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
