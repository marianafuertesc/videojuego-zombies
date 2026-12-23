// Globos de texto pixelados (como los de tus imágenes) con una letra hecha a mano.
// Cada letra es una rejilla de 5 x 7: 7 filas y en cada una "1" es un píxel pintado.

const LETRAS = {
  A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110',
  C: '01110 10001 10000 10000 10000 10001 01110', D: '11110 10001 10001 10001 10001 10001 11110',
  E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01110 10001 10000 10111 10001 10001 01110', H: '10001 10001 10001 11111 10001 10001 10001',
  I: '01110 00100 00100 00100 00100 00100 01110', J: '00111 00010 00010 00010 00010 10010 01100',
  K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001',
  O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000',
  Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100',
  U: '10001 10001 10001 10001 10001 10001 01110', V: '10001 10001 10001 10001 10001 01010 00100',
  W: '10001 10001 10001 10101 10101 11011 10001', X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
  0: '01110 10011 10101 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110',
  2: '01110 10001 00001 00110 01000 10000 11111', 3: '11110 00001 00001 01110 00001 00001 11110',
  4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
  6: '01110 10000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000',
  8: '01110 10001 10001 01110 10001 10001 01110', 9: '01110 10001 10001 01111 00001 00001 01110',
  '.': '00000 00000 00000 00000 00000 00000 00100', ',': '00000 00000 00000 00000 00000 00100 01000',
  ':': '00000 00100 00000 00000 00000 00100 00000', '-': '00000 00000 00000 01110 00000 00000 00000',
  '!': '00100 00100 00100 00100 00100 00000 00100', '¡': '00100 00000 00100 00100 00100 00100 00100',
  '?': '01110 10001 00001 00110 00100 00000 00100', '¿': '00100 00000 00100 01100 10000 10001 01110',
};
// Las letras con tilde o virgulilla son la letra normal con una marca arriba.
const MARCAS = { Á: ['A', '00010 00100'], É: ['E', '00010 00100'], Í: ['I', '00010 00100'], Ó: ['O', '00010 00100'], Ú: ['U', '00010 00100'], Ñ: ['N', '01101 10110'] };

// Parte la frase en renglones de máximo `largo` letras, sin cortar palabras.
function renglones(frase, largo) {
  const lineas = [''];
  for (const palabra of frase.toUpperCase().split(' ')) {
    const actual = lineas[lineas.length - 1];
    if (!actual) lineas[lineas.length - 1] = palabra;
    else if (actual.length + 1 + palabra.length <= largo) lineas[lineas.length - 1] = actual + ' ' + palabra;
    else lineas.push(palabra);
  }
  return lineas;
}

// Dibuja el globo con su texto y devuelve la imagen. Su punto de referencia es la punta del pico.
export function globoPixel(escena, frase) {
  const clave = 'globo:' + frase;
  const lineas = renglones(frase, 20);
  const ancho = Math.max(30, Math.max(...lineas.map((l) => l.length)) * 6 - 1 + 14);
  const cuerpo = lineas.length * 11 + 8;
  const alto = cuerpo + 5; // + el pico
  const punta = 11; // columna de la punta del pico

  if (!escena.textures.exists(clave)) {
    const t = escena.textures.createCanvas(clave, ancho, alto);
    const c = t.getContext();
    const r = (color, x, y, w = 1, h = 1) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    const negro = '#000000';
    const lila = '#b3b7f4';
    const lilaClaro = '#dfe1ff';
    // Relleno blanco con las esquinas escalonadas.
    r('#ffffff', 3, 1, ancho - 6, cuerpo - 2);
    r('#ffffff', 2, 2, ancho - 4, cuerpo - 4);
    r('#ffffff', 1, 3, ancho - 2, cuerpo - 6);
    // Sombra lila en la parte de abajo.
    r(lilaClaro, 3, cuerpo - 3, ancho - 6);
    r(lila, 3, cuerpo - 2, ancho - 6);
    r(lila, 1, cuerpo - 4);
    r(lila, ancho - 2, cuerpo - 4);
    r(lilaClaro, 1, cuerpo - 5);
    r(lilaClaro, ancho - 2, cuerpo - 5);
    // Borde negro.
    r(negro, 3, 0, ancho - 6);
    r(negro, 3, cuerpo - 1, ancho - 6);
    r(negro, 0, 3, 1, cuerpo - 6);
    r(negro, ancho - 1, 3, 1, cuerpo - 6);
    for (const [x, y] of [[2, 1], [1, 2], [ancho - 3, 1], [ancho - 2, 2], [2, cuerpo - 2], [1, cuerpo - 3], [ancho - 3, cuerpo - 2], [ancho - 2, cuerpo - 3]]) r(negro, x, y);
    // El pico, hacia abajo a la izquierda.
    r(lilaClaro, punta + 2, cuerpo - 2, 4);
    r(lila, punta + 2, cuerpo - 1, 4);
    r(negro, punta + 1, cuerpo);
    r(lila, punta + 2, cuerpo, 3);
    r(negro, punta + 5, cuerpo);
    r(negro, punta, cuerpo + 1);
    r(lila, punta + 1, cuerpo + 1, 2);
    r(negro, punta + 3, cuerpo + 1, 2);
    r(negro, punta + 1, cuerpo + 2, 2);
    // Las letras, centradas.
    lineas.forEach((linea, n) => {
      let x = Math.floor((ancho - (linea.length * 6 - 1)) / 2);
      const y = 5 + n * 11;
      for (const letra of linea) {
        const [base, marca] = MARCAS[letra] || [letra, null];
        (LETRAS[base] || '').split(' ').forEach((fila, f) => {
          for (let i = 0; i < fila.length; i++) if (fila[i] === '1') r('#111111', x + i, y + f);
        });
        if (marca) {
          marca.split(' ').forEach((fila, f) => {
            for (let i = 0; i < fila.length; i++) if (fila[i] === '1') r('#111111', x + i, y - 3 + f);
          });
        }
        x += 6;
      }
    });
    t.refresh();
  }
  return escena.add.image(0, 0, clave).setOrigin((punta + 1) / ancho, 1).setDepth(11);
}
