// Cada dibujo de zombi mide distinto. Aquí están sus medidas (en píxeles del dibujo) para
// que en cada nivel todos los zombis normales se vean de la misma altura.
//   alto = de la cabeza a los pies · pies = fila donde pisa · centro = mitad del cuerpo
//   cuadro = alto del cuadro completo
const GRANDE = { alto: 58, pies: 62, centro: 25, cuadro: 64 }; // los de 48x64
const DE_MARIANA = { alto: 33, pies: 42, centro: 21, cuadro: 44 };
const TALLAS = {
  zombi: { alto: 36, pies: 37, centro: 16, cuadro: 38 },
  zombi_chica: { alto: 31, pies: 41, centro: 16, cuadro: 42 },
  zombi_balde: { alto: 38, pies: 41, centro: 17, cuadro: 42 },
  zombi_azul: GRANDE,
  zombi_castano: GRANDE,
};

export const talla = (clave) => TALLAS[clave] || DE_MARIANA;
