// Los tres fondos de la mansión de Soto, dibujados en pixel art (400×225).
const ORO = '#e3b84b';
const ORO_OSCURO = '#9c7526';
const ORO_CLARO = '#ffe9a3';

function lienzo(escena, clave, dibujar) {
  if (escena.textures.exists(clave)) return clave;
  const t = escena.textures.createCanvas(clave, 400, 225);
  const g = t.getContext();
  const r = (color, x, y, w, h) => {
    g.fillStyle = color;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const ovalo = (color, cx, cy, rx, ry) => {
    for (let y = -ry; y <= ry; y++) {
      const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
      r(color, cx - w, cy + y, w * 2, 1);
    }
  };
  dibujar(r, ovalo);
  t.refresh();
  return clave;
}

// Ventana alta con arco y luz por dentro.
function ventana(r, ovalo, x, y, w, h, vidrio = '#ffd98a') {
  ovalo(ORO_OSCURO, x + w / 2, y, w / 2 + 2, w / 2 + 2);
  r(ORO_OSCURO, x - 2, y, w + 4, h + 2);
  ovalo(vidrio, x + w / 2, y, w / 2, w / 2);
  r(vidrio, x, y, w, h);
  r(ORO_OSCURO, x + w / 2, y - w / 2, 1, h + w / 2);
  r(ORO_OSCURO, x, y + h / 2, w, 1);
}

function columna(r, x, y, h) {
  r('#f4ecdc', x, y, 10, h);
  r('#cfc2a8', x + 7, y, 3, h);
  r('#fffaf0', x + 2, y, 1, h);
  r(ORO, x - 3, y - 5, 16, 5);
  r(ORO, x - 3, y + h, 16, 5);
}

function candelabro(r, ovalo, x, y, escala) {
  const e = (n) => Math.round(n * escala);
  r(ORO_OSCURO, x, 0, 2, y);
  [[10, 0], [22, 9], [34, 20]].forEach(([ancho, baja]) => {
    ovalo(ORO, x + 1, y + e(baja), e(ancho), e(3));
    ovalo(ORO_OSCURO, x + 1, y + e(baja) + 1, e(ancho) - 2, e(2));
    for (let i = -ancho; i <= ancho; i += 6) {
      r('#fff4d0', x + e(i), y + e(baja) - e(6), 2, e(5)); // vela
      r('#ffb23c', x + e(i), y + e(baja) - e(8), 2, 2); // llama
      r('#bfe6ff', x + e(i) + 1, y + e(baja) + e(3), 1, e(5)); // cristales
      r('#ffffff', x + e(i), y + e(baja) + e(8), 2, 2);
    }
  });
  ovalo(ORO_CLARO, x + 1, y + e(29), e(5), e(5));
}

// 1) Por fuera: la mansión de noche.
export function fondoFachada(escena) {
  return lienzo(escena, 'mansion-fachada', (r, ovalo) => {
    ['#0d1030', '#141844', '#1d2258', '#2a2d68'].forEach((c, i) => r(c, 0, i * 45, 400, 45));
    for (let i = 0; i < 70; i++) r('#fff', (i * 97) % 400, (i * 37) % 90, 1, 1);
    ovalo('#f6f1d5', 45, 32, 14, 14);
    // cuerpo central, alas, techos y cúpula
    ovalo(ORO, 250, 52, 34, 26);
    r(ORO_CLARO, 248, 14, 4, 14);
    r('#efe6d2', 110, 82, 280, 98);
    r('#fbf5e6', 200, 56, 100, 124);
    r('#40345c', 104, 72, 96, 12);
    r('#40345c', 300, 72, 92, 12);
    for (let i = 0; i < 18; i++) r('#40345c', 196 + i * 3, 56 - i, 108 - i * 6, 1);
    r(ORO, 104, 83, 288, 3);
    r(ORO, 196, 56, 108, 3);
    r(ORO, 110, 128, 280, 2);
    for (const x of [122, 148, 174, 312, 338, 364]) {
      ventana(r, ovalo, x, 100, 14, 20);
      ventana(r, ovalo, x, 146, 14, 24);
    }
    for (const x of [212, 243, 274]) ventana(r, ovalo, x, 82, 14, 28);
    // puerta grande con columnas
    ovalo(ORO, 250, 140, 24, 20);
    r(ORO, 226, 140, 48, 40);
    ovalo('#5a2f1c', 250, 141, 20, 16);
    r('#5a2f1c', 230, 141, 40, 39);
    r(ORO_OSCURO, 249, 126, 2, 54);
    r(ORO_CLARO, 244, 156, 3, 3);
    r(ORO_CLARO, 253, 156, 3, 3);
    for (const x of [200, 216, 278, 294]) columna(r, x - 3, 122, 54);
    // jardín, camino, palmas y fuentecita
    r('#1f4a33', 0, 180, 400, 45);
    r('#cbbd9d', 0, 196, 400, 20);
    r('#cbbd9d', 224, 180, 52, 18);
    for (let x = 0; x < 400; x += 16) r('#b3a384', x, 196, 1, 20);
    for (let x = 118; x < 392; x += 22) if (x < 210 || x > 282) ovalo('#2f6b45', x, 180, 11, 8);
    for (const x of [86, 392]) {
      r('#6b4a2b', x, 110, 5, 72);
      for (const [dx, dy] of [[-20, 4], [-13, -8], [0, -13], [13, -8], [20, 4]]) ovalo('#2f7d4a', x + 2 + dx / 2, 108 + dy / 2, 13, 4);
    }
    for (const x of [206, 290]) {
      r(ORO_OSCURO, x, 168, 3, 22);
      ovalo('#ffe08a', x + 1, 165, 4, 5);
    }
  });
}

// 2) El vestíbulo: fuente en la piscina, dos escaleras y un candelabro gigante.
export function fondoVestibulo(escena) {
  return lienzo(escena, 'mansion-vestibulo', (r, ovalo) => {
    r('#7a1f33', 0, 0, 400, 130);
    for (let x = 4; x < 400; x += 16) for (let y = 6; y < 120; y += 16) r('#8e2a40', x + (y % 32 ? 8 : 0), y, 3, 3);
    r(ORO, 0, 0, 400, 5);
    r(ORO_OSCURO, 0, 5, 400, 2);
    // ventanales al fondo
    for (const x of [140, 188, 236]) ventana(r, ovalo, x, 34, 24, 40, '#23306b');
    for (const x of [144, 160, 196, 212, 244, 258]) r('#fff', x, 30 + (x % 23), 1, 1);
    // piso de mármol en cuadros
    r('#ece5d8', 0, 130, 400, 95);
    for (let fila = 0, y = 130; y < 225; fila++, y += 8 + fila * 2) {
      const ancho = 20 + fila * 6;
      for (let i = -12; i < 12; i++) if ((i + fila) % 2 === 0) r('#b9aec4', 200 + i * ancho, y, ancho, 8 + (fila + 1) * 2);
    }
    // puertas y segundo piso
    for (const x of [14, 362]) {
      r(ORO, x - 3, 44, 30, 44);
      r('#4a2416', x, 47, 24, 41);
      r(ORO_CLARO, x + 18, 68, 2, 3);
    }
    r('#f4ecdc', 0, 88, 130, 8);
    r('#f4ecdc', 270, 88, 130, 8);
    r(ORO, 0, 94, 130, 2);
    r(ORO, 270, 94, 130, 2);
    for (const x of [52, 112, 278, 338]) columna(r, x, 101, 40);
    // dos escaleras, una a cada lado, con alfombra roja y baranda dorada
    for (const lado of [1, -1]) {
      const X = (x) => (lado === 1 ? x : 400 - x);
      const caja = (c, x, y, w, h) => r(c, lado === 1 ? x : 400 - x - w, y, w, h);
      for (let i = 0; i < 16; i++) {
        const x = 128 - i * 5.6;
        const y = 188 - i * 6.2;
        caja('#cfc2a8', x - 34, y, 40, 225 - y > 30 ? 9 : 7);
        caja('#f7f1e3', x - 34, y, 40, 2);
        caja('#b3263c', x - 26, y, 24, 7);
        caja('#d84a5c', x - 26, y, 24, 2);
      }
      for (let i = 0; i <= 16; i++) {
        const x = X(134 - i * 5.6);
        const y = 188 - i * 6.2;
        r(ORO_OSCURO, x - 1, y - 14, 2, 15);
        r(ORO, x - 4, y - 17, 8, 3);
      }
    }
    // piscina redonda con la fuente en el centro
    ovalo(ORO, 200, 172, 60, 22);
    ovalo('#f4ecdc', 200, 171, 57, 20);
    ovalo('#2b8fc4', 200, 172, 51, 16);
    ovalo('#52bfe6', 200, 174, 44, 12);
    for (const [x, y] of [[165, 170], [178, 181], [216, 179], [232, 168], [190, 184]]) r('#d8f6ff', x, y, 7, 1);
    r('#f4ecdc', 196, 138, 8, 34);
    ovalo(ORO, 200, 152, 22, 6);
    ovalo('#52bfe6', 200, 151, 19, 4);
    ovalo(ORO, 200, 137, 12, 4);
    ovalo('#52bfe6', 200, 136, 10, 2);
    r(ORO_CLARO, 198, 128, 4, 9);
    candelabro(r, ovalo, 199, 36, 1.5);
  });
}

// 3) La sala de arriba: ventanales, chimenea, cuadros y sillones.
export function fondoSala(escena) {
  return lienzo(escena, 'mansion-sala', (r, ovalo) => {
    r('#1f4c4a', 0, 0, 400, 160);
    for (let x = 0; x < 400; x += 20) r('#245956', x, 0, 7, 160);
    r(ORO, 0, 0, 400, 5);
    r(ORO, 0, 154, 400, 6);
    // ventanales con las montañas de noche y cortinas
    for (const x of [30, 314]) {
      ventana(r, ovalo, x, 50, 56, 90, '#1b2458');
      for (let i = 0; i < 56; i++) {
        const alto = 22 + Math.round(12 * Math.sin((i + x) / 9));
        r('#101a33', x + i, 140 - alto, 1, alto);
      }
      for (let i = 0; i < 9; i++) r('#fff', x + ((i * 23) % 52), 34 + ((i * 17) % 50), 1, 1);
      r('#8e1f36', x - 14, 18, 14, 136);
      r('#8e1f36', x + 56, 18, 14, 136);
      r(ORO, x - 14, 100, 14, 4);
      r(ORO, x + 56, 100, 14, 4);
    }
    // cuadro grande con marco dorado
    r(ORO, 166, 28, 68, 48);
    r(ORO_OSCURO, 169, 31, 62, 42);
    r('#8fc4e8', 172, 34, 56, 36);
    for (let i = 0; i < 56; i++) r('#3f7d52', 172 + i, 58 - Math.round(8 * Math.sin(i / 10)), 1, 12 + Math.round(8 * Math.sin(i / 10)));
    ovalo('#ffe08a', 214, 43, 5, 5);
    // chimenea
    r('#f4ecdc', 158, 88, 84, 66);
    r(ORO, 152, 84, 96, 7);
    r('#1a1210', 174, 108, 52, 46);
    for (const [x, h, c] of [[184, 16, '#e0452b'], [192, 26, '#ff8a2a'], [201, 20, '#e0452b'], [209, 24, '#ffb23c'], [196, 14, '#ffe08a']]) r(c, x, 154 - h, 8, h);
    candelabro(r, ovalo, 119, 24, 0.7);
    candelabro(r, ovalo, 279, 24, 0.7);
    // piso de madera y alfombra
    r('#6b3f26', 0, 160, 400, 65);
    for (let y = 166; y < 225; y += 9) r('#57321e', 0, y, 400, 1);
    ovalo(ORO, 200, 198, 150, 24);
    ovalo('#9c2a44', 200, 198, 144, 21);
    ovalo('#b8425a', 200, 198, 100, 13);
    // sofá de ustedes y sillón de Soto
    const mueble = (x, ancho) => {
      r(ORO, x - 2, 146, ancho + 4, 40);
      r('#f1e4c6', x, 148, ancho, 36);
      for (let i = x + 12; i < x + ancho - 6; i += 18) r('#d9c59a', i, 158, 2, 2);
      r('#e4d2a8', x, 178, ancho, 14);
      for (const bx of [x - 10, x + ancho - 2]) {
        ovalo(ORO, bx + 6, 170, 8, 6);
        r(ORO, bx - 1, 170, 14, 24);
        r('#f1e4c6', bx + 1, 172, 10, 20);
      }
      r(ORO_OSCURO, x - 6, 192, 4, 8);
      r(ORO_OSCURO, x + ancho + 2, 192, 4, 8);
    };
    mueble(92, 110);
    mueble(262, 48);
  });
}
