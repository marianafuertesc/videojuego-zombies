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
// Minúsculas: ocupan las filas de abajo; las que "cuelgan" (g, j, p, q, y) tienen 9 filas.
const o5 = '00000 00000 '; // dos filas vacías arriba
Object.assign(LETRAS, {
  a: o5 + '01110 00001 01111 10001 01111', b: '10000 10000 11110 10001 10001 10001 11110',
  c: o5 + '01110 10000 10000 10001 01110', d: '00001 00001 01111 10001 10001 10001 01111',
  e: o5 + '01110 10001 11111 10000 01110', f: '00110 01001 01000 11100 01000 01000 01000',
  g: o5 + '01111 10001 10001 10001 01111 00001 01110', h: '10000 10000 10110 11001 10001 10001 10001',
  i: '00100 00000 01100 00100 00100 00100 01110', j: '00010 00000 00110 00010 00010 00010 00010 10010 01100',
  k: '10000 10000 10010 10100 11000 10100 10010', l: '01100 00100 00100 00100 00100 00100 01110',
  m: o5 + '11010 10101 10101 10101 10101', n: o5 + '10110 11001 10001 10001 10001',
  o: o5 + '01110 10001 10001 10001 01110', p: o5 + '11110 10001 10001 10001 11110 10000 10000',
  q: o5 + '01111 10001 10001 10001 01111 00001 00001', r: o5 + '10110 11001 10000 10000 10000',
  s: o5 + '01111 10000 01110 00001 11110', t: '01000 01000 11100 01000 01000 01001 00110',
  u: o5 + '10001 10001 10001 10011 01101', v: o5 + '10001 10001 10001 01010 00100',
  w: o5 + '10001 10001 10101 10101 01010', x: o5 + '10001 01010 00100 01010 10001',
  y: o5 + '10001 10001 10001 10001 01111 00001 01110', z: o5 + '11111 00010 00100 01000 11111',
  ı: o5 + '01100 00100 00100 00100 01110', // i sin punto, para la í
});

// Las letras con tilde o virgulilla son la letra normal con una marca arriba.
const MARCAS = { á: ['a', '00010 00100'], é: ['e', '00010 00100'], í: ['ı', '00010 00100'], ó: ['o', '00010 00100'], ú: ['u', '00010 00100'], ñ: ['n', '01101 10110'], Á: ['A', '00010 00100'], É: ['E', '00010 00100'], Í: ['I', '00010 00100'], Ó: ['O', '00010 00100'], Ú: ['U', '00010 00100'], Ñ: ['N', '01101 10110'] };

export const ESCALA_GLOBO = 2 / 3;

// Parte la frase en renglones de máximo `largo` letras, sin cortar palabras.
function renglones(frase, largo) {
  const lineas = [''];
  for (const palabra of frase.split(' ')) {
    const actual = lineas[lineas.length - 1];
    if (!actual) lineas[lineas.length - 1] = palabra;
    else if (actual.length + 1 + palabra.length <= largo) lineas[lineas.length - 1] = actual + ' ' + palabra;
    else lineas.push(palabra);
  }
  return lineas;
}

// Dibuja el globo con su texto y devuelve la imagen. Su punto de referencia es la punta del pico.
export function globoPixel(escena, frase, picoDerecha = false) {
  const clave = (picoDerecha ? 'globo>:' : 'globo:') + frase;
  const lineas = renglones(frase, 26);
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
    // El pico, hacia abajo (a la izquierda o, en espejo, a la derecha).
    const p = (color, x, y, w = 1) => r(color, picoDerecha ? ancho - x - w : x, y, w);
    p(lilaClaro, punta + 2, cuerpo - 2, 4);
    p(lila, punta + 2, cuerpo - 1, 4);
    p(negro, punta + 1, cuerpo);
    p(lila, punta + 2, cuerpo, 3);
    p(negro, punta + 5, cuerpo);
    p(negro, punta, cuerpo + 1);
    p(lila, punta + 1, cuerpo + 1, 2);
    p(negro, punta + 3, cuerpo + 1, 2);
    p(negro, punta + 1, cuerpo + 2, 2);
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
            for (let i = 0; i < fila.length; i++) if (fila[i] === '1') r('#111111', x + i, y + f + (base === base.toLowerCase() ? 0 : -3));
          });
        }
        x += 6;
      }
    });
    t.refresh();
  }
  // Se dibuja a 2/3 de tamaño: cada píxel de la letra son 2 píxeles de pantalla.
  return escena.add.image(0, 0, clave).setOrigin(picoDerecha ? 1 - (punta + 1) / ancho : (punta + 1) / ancho, 1).setScale(ESCALA_GLOBO).setDepth(11);
}

// Pone el globo con el pico justo en x. Si así se saldría por la derecha, el pico pasa al
// otro lado: antes el globo se corría y parecía que hablaba la otra persona.
export function globoSobre(escena, frase, x, escala, derecha) {
  const globo = globoPixel(escena, frase);
  if (x + (globo.width - 12) * escala <= derecha - 3) return globo.setX(x);
  globo.destroy();
  return globoPixel(escena, frase, true).setX(x);
}
