// El dibujo de las alcantarillas (Nivel 2), hecho con código en estilo retro.
// Todo se pinta en un "lienzo" (canvas), un píxel por cada píxel del mundo.

export const ANCHO_MUNDO = 2400;
export const ALTO_MUNDO = 960;
export const CALLE = 245; // altura del piso de arriba (el campus)
export const PISOS_Y = [470, 690, 910]; // los tres pisos bajo tierra

// Charcos radiactivos: [desde x, hasta x, piso]
export const CHARCOS = [
  [800, 860, 690], [1500, 1560, 690],
  [600, 660, 910], [1100, 1165, 910], [1650, 1710, 910],
];

// Números "al azar" que salen siempre iguales (para que el dibujo no cambie cada vez).
let semilla = 7;
const azar = (n) => {
  semilla = (semilla * 16807) % 2147483647;
  return semilla % n;
};

export function pintarAlcantarilla(ctx) {
  semilla = 7;
  const r = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const circulo = (color, x, y, radio) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radio, 0, Math.PI * 2);
    ctx.fill();
  };

  // La tierra, con piedras.
  r('#1d1410', 0, 250, ANCHO_MUNDO, ALTO_MUNDO - 250);
  for (let i = 0; i < 2600; i++) {
    const x = azar(ANCHO_MUNDO);
    const y = 255 + azar(ALTO_MUNDO - 260);
    r(['#2c1f17', '#38291d', '#120c09', '#44352a'][azar(4)], x, y, 2 + azar(5), 2 + azar(3));
  }

  const tubo = (x, y, w, color, brillo, sombra) => {
    r('#0d0d10', x, y - 1, w, 12);
    r(color, x, y, w, 10);
    r(brillo, x, y + 2, w, 2);
    r(sombra, x, y + 8, w, 2);
    for (let i = x + 20; i < x + w - 6; i += 90) {
      r('#0d0d10', i - 1, y - 3, 8, 16);
      r(sombra, i, y - 2, 6, 14);
      r(brillo, i + 1, y - 1, 2, 12);
    }
  };

  PISOS_Y.forEach((piso, nivel) => {
    const x0 = nivel === 0 ? 200 : 60;
    const x1 = 2340;
    const techo = piso - 160;
    const tonos = [
      ['#34433f', '#3b4b45', '#2e3b39', '#42524a'],
      ['#2f3a4a', '#374356', '#293341', '#3d4a5c'],
      ['#3a3346', '#433a50', '#332d3e', '#4a4158'],
    ][nivel];

    // Pared de ladrillos del fondo.
    r('#161c1b', x0, techo, x1 - x0, piso - techo);
    for (let fila = 0; fila * 9 < piso - techo; fila++) {
      for (let x = x0 - (fila % 2) * 9; x < x1; x += 19) {
        const px = Math.max(x, x0);
        const w = Math.min(x + 18, x1) - px;
        if (w <= 0) continue;
        r(tonos[azar(4)], px, techo + fila * 9, w, 8);
        r('rgba(255,255,255,0.07)', px, techo + fila * 9, w, 1);
      }
    }
    // Manchas de humedad y musgo.
    for (let i = 0; i < 110; i++) {
      const x = x0 + azar(x1 - x0 - 30);
      const y = techo + azar(130);
      for (let k = 0; k < 14; k++) {
        r(azar(2) ? 'rgba(86,140,60,0.55)' : 'rgba(40,80,40,0.5)', x + azar(22), y + azar(10), 2 + azar(3), 2);
      }
    }
    // Sombra arriba (techo) y abovedado.
    const sombra = ctx.createLinearGradient(0, techo, 0, techo + 70);
    sombra.addColorStop(0, 'rgba(0,0,0,0.75)');
    sombra.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sombra;
    ctx.fillRect(x0, techo, x1 - x0, 70);

    // Columnas de piedra con arcos.
    for (let x = x0 + 60; x < x1 - 40; x += 260) {
      for (let y = techo; y < piso; y += 14) {
        r('#0e1112', x - 1, y - 1, 26, 15);
        r('#59625f', x, y, 24, 13);
        r('#747d79', x, y, 24, 2);
        r('#414947', x + 18, y + 2, 6, 11);
      }
      ctx.strokeStyle = '#59625f';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(x + 142, techo + 92, 118, Math.PI * 1.17, Math.PI * 1.83);
      ctx.stroke();
    }

    // Bocas de desagüe con rejilla y un hilo de agua verdosa.
    for (let x = x0 + 190; x < x1 - 80; x += 520) {
      const y = piso - 62;
      circulo('#0c0f10', x, y, 27);
      circulo('#6b736f', x, y, 25);
      circulo('#353c3a', x, y, 21);
      circulo('#05080a', x, y, 18);
      for (let i = -12; i <= 12; i += 8) r('#6b736f', x + i - 1, y - 16, 2, 32);
      r('#4fae6a', x - 4, y + 14, 8, piso - y - 14);
      r('#a6f0ae', x - 2, y + 16, 2, piso - y - 18);
    }

    // Tuberías.
    tubo(x0, techo + 16, x1 - x0, '#7a5a3a', '#b98d5c', '#4d3824');
    for (let x = x0 + 330; x < x1 - 300; x += 610) {
      tubo(x, techo + 40, 230, '#4f7d74', '#85b9a9', '#2f4f4a');
      r('#2f4f4a', x + 228, techo + 40, 10, piso - techo - 40);
      r('#85b9a9', x + 230, techo + 40, 2, piso - techo - 40);
      // válvula roja
      circulo('#1a0806', x + 233, piso - 70, 10);
      circulo('#c23a2b', x + 233, piso - 70, 8);
      circulo('#5b130d', x + 233, piso - 70, 3);
      r('#f08070', x + 227, piso - 75, 4, 2);
    }

    // Avisos de peligro radiactivo.
    for (let x = x0 + 450; x < x1 - 100; x += 700) {
      const y = piso - 104;
      r('#111111', x - 16, y - 16, 32, 32);
      r('#f2c522', x - 14, y - 14, 28, 28);
      ctx.fillStyle = '#111111';
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.arc(x, y, 11, k * 2.094 - 0.5, k * 2.094 + 0.5);
        ctx.fill();
      }
      circulo('#f2c522', x, y, 4);
      circulo('#111111', x, y, 2);
    }

    // Barriles tóxicos, huesos y telarañas.
    for (let x = x0 + 380; x < x1 - 120; x += 430) {
      r('#0b0f08', x - 1, piso - 35, 26, 35);
      r('#5d7a2c', x, piso - 34, 24, 34);
      r('#86a845', x + 3, piso - 34, 4, 34);
      for (const dy of [30, 17, 4]) r('#2d3a18', x, piso - dy, 24, 3);
      r('#8dff5a', x + 4, piso - 37, 17, 4);
      r('#8dff5a', x + 17, piso - 34, 3, 12);
      r('#d8d2bd', x + 40, piso - 4, 14, 3);
      circulo('#d8d2bd', x + 60, piso - 6, 5);
      r('#111111', x + 57, piso - 8, 2, 2);
      r('#111111', x + 61, piso - 8, 2, 2);
    }
    ctx.strokeStyle = 'rgba(230,230,230,0.35)';
    ctx.lineWidth = 1;
    for (let x = x0 + 86; x < x1 - 60; x += 520) {
      for (let k = 0; k <= 4; k++) {
        ctx.beginPath();
        ctx.moveTo(x, techo);
        ctx.lineTo(x + 34 - k * 8, techo + k * 8 + 2);
        ctx.stroke();
      }
    }

    // El andén de piedra por donde caminan.
    for (let x = x0; x < x1; x += 32) {
      const w = Math.min(31, x1 - x);
      r('#0e1112', x, piso, w + 1, 17);
      r('#7b837c', x, piso, w, 15);
      r('#aab2a8', x, piso, w, 3);
      r('#555c58', x, piso + 11, w, 4);
      if (azar(3) === 0) r('#4d7a38', x + azar(20), piso, 6 + azar(8), 3);
    }

    // El canal de agua sucia, por debajo del andén.
    r('#123a34', x0, piso + 17, x1 - x0, 30);
    r('#1d5a4c', x0, piso + 17, x1 - x0, 9);
    r('#3f8f70', x0, piso + 17, x1 - x0, 2);
    for (let i = 0; i < 260; i++) r('#4fae86', x0 + azar(x1 - x0 - 16), piso + 21 + azar(22), 4 + azar(12), 1);
    // Muros de los extremos.
    for (const x of [x0 - 16, x1]) {
      for (let y = techo; y < piso + 46; y += 12) {
        r('#0e1112', x, y, 16, 12);
        r('#545d5a', x + 1, y + 1, 14, 10);
      }
    }
  });

  // Los charcos radiactivos cortan el andén.
  for (const [a, b, piso] of CHARCOS) {
    // Arriba del ácido sigue la misma pared de ladrillos del fondo (no un hueco negro).
    const tonos = piso === 690 ? ['#2f3a4a', '#374356', '#293341'] : ['#3a3346', '#433a50', '#332d3e'];
    r('#161c1b', a, piso, b - a, 10);
    for (let x = a; x < b; x += 19) r(tonos[azar(3)], x, piso, Math.min(18, b - x), 8);
    r('rgba(80,255,60,0.18)', a, piso, b - a, 10); // reflejo verde
    r('#3fbf2a', a, piso + 10, b - a, 30);
    r('#c8ff6a', a, piso + 10, b - a, 3);
    for (let i = 0; i < 18; i++) r('#8dff5a', a + azar(b - a - 4), piso + 16 + azar(20), 3, 2);
    for (let i = 0; i < 6; i++) {
      r('#f2c522', a - 12, piso + i * 2, 6, 2);
      r('#f2c522', b + 6, piso + i * 2, 6, 2);
    }
  }

  // Los pozos por donde se baja: hueco en el techo y en el andén de arriba.
  for (const [x, desde, hasta] of [[440, CALLE, 470], [2250, 470, 690], [150, 690, 910]]) {
    r('#4f5552', x - 20, desde, 40, hasta - 160 - desde);
    r('#4f5552', x - 18, desde, 36, 46);
    for (let y = desde + 2; y < hasta - 162; y += 13) r('#6b736f', x - 17, y, 34, 11);
    r('#59625f', x - 22, desde, 4, hasta - 160 - desde);
    r('#59625f', x + 18, desde, 4, hasta - 160 - desde);
  }
  // Las escaleras de mano (incluida la de salida, al final).
  for (const [x, desde, hasta] of [[440, CALLE, 470], [2250, 470, 690], [150, 690, 910], [2290, 750, 910]]) {
    r('#111111', x - 12, desde, 5, hasta - desde);
    r('#111111', x + 7, desde, 5, hasta - desde);
    r('#b8772f', x - 11, desde, 3, hasta - desde);
    r('#b8772f', x + 8, desde, 3, hasta - desde);
    for (let y = desde + 6; y < hasta - 2; y += 11) {
      r('#111111', x - 9, y - 1, 18, 5);
      r('#d9954a', x - 8, y, 16, 3);
    }
  }
  // La boca de salida, con luz de día.
  circulo('#59625f', 2290, 752, 24);
  circulo('#bfe8ff', 2290, 752, 18);
  r('#111111', 2288, 734, 4, 36);
}
