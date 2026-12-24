// Modo para recorrer la historia (?mariana): nadie pierde vida y una sola persona juega con
// Mariana; Camilo la sigue o pelea solo. Todas las escenas salen como en el juego normal.
export const MARIANA = new URLSearchParams(window.location.search).has('mariana');

// Lo que se sabe de la partida en línea (lo llena enlinea.js).
export const EN_LINEA = {
  activo: false, // true en el computador de Mariana mientras juega con Camilo
  miraAparte: false, // el nivel quiere el mouse de Camilo por separado (el río)
  raton: { x: 0.5, y: 0.5, abajo: false }, // dónde apunta Camilo, de 0 a 1
};

// Las instrucciones de la pantalla: en línea los dos usan las mismas teclas.
export const controles = (enUnTeclado) =>
  EN_LINEA.activo ? 'Cada uno: flechas moverse · Espacio saltar · F golpear o disparar · ↓ recargar' : enUnTeclado;
