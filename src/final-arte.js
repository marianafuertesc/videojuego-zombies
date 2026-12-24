// Dibujos del final: la mansión en la montaña, la sala del refugio, las mascotas y el sofá.

function lienzo(escena, clave, w, h, dibujar) {
  if (escena.textures.exists(clave)) return clave;
  const t = escena.textures.createCanvas(clave, w, h);
  const g = t.getContext();
  const r = (color, x, y, ancho, alto) => {
    g.fillStyle = color;
    g.fillRect(Math.round(x), Math.round(y), Math.round(ancho), Math.round(alto));
  };
  const ovalo = (color, cx, cy, rx, ry) => {
    for (let y = -ry; y <= ry; y++) {
      const medio = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
      r(color, cx - medio, cy + y, medio * 2, 1);
    }
  };
  dibujar(r, ovalo);
  t.refresh();
  return clave;
}

// Árbol alto y oscuro de copa plana.
function arbol(r, ovalo, x, base, alto) {
  r('#14211f', x, base - alto, 3, alto);
  r('#14211f', x - 7, base - alto + 14, 8, 2);
  for (const [dx, dy, rx] of [[0, -4, 26], [-18, 6, 16], [18, 8, 18], [4, -12, 15]]) {
    ovalo('#173129', x + dx, base - alto + dy, rx, 7);
    ovalo('#21453a', x + dx - 3, base - alto + dy - 3, rx - 8, 3);
  }
}

// La casa colgada de la roca, con la cascada en la mitad y la casa redonda arriba.
export function fondoMansion(escena) {
  return lienzo(escena, 'final-mansion', 400, 225, (r, ovalo) => {
    ['#27384a', '#334a5c', '#476270', '#5f7a80', '#7c9088'].forEach((c, i) => r(c, 0, i * 45, 400, 46));
    for (let i = 0; i < 400; i++) {
      const lejos = 110 + Math.round(26 * Math.sin(i / 37) + 10 * Math.sin(i / 13));
      r('#2c4550', i, lejos, 1, 225 - lejos);
    }
    for (const [x, h] of [[30, 120], [64, 92], [352, 150], [384, 116], [318, 170]]) arbol(r, ovalo, x, 200, h);
    arbol(r, ovalo, 150, 60, 44);
    arbol(r, ovalo, 262, 60, 36);
    // la roca
    r('#3b4148', 118, 88, 122, 112);
    r('#343a41', 240, 112, 62, 88);
    r('#2e343a', 92, 140, 30, 60);
    for (let i = 0; i < 150; i++) r(i % 2 ? '#4c535b' : '#262b31', 96 + ((i * 37) % 200), 114 + ((i * 23) % 82), 7, 1);
    // pisos iluminados a la derecha, con escaleras
    for (const [x, y, w, h] of [[234, 90, 52, 24], [250, 122, 58, 22], [242, 154, 68, 20], [222, 176, 80, 22]]) {
      r('#ffc96b', x, y, w, h);
      for (let i = x; i < x + w; i += 9) r('#3a2a20', i, y, 2, h);
      r('#fff0c0', x + 3, y + 3, 5, 6);
      r('#17191d', x - 6, y - 4, w + 14, 4);
      r('#17191d', x - 4, y + h, w + 10, 3);
      for (let i = x; i < x + w + 6; i += 7) ovalo('#2c5a40', i, y - 5, 4, 2);
    }
    for (let i = 0; i < 14; i++) r('#e8d2a0', 306 + i * 3, 196 - i * 3, 10, 2);
    // la casa redonda de arriba y su techo
    ovalo('#ffc96b', 200, 80, 96, 10);
    r('#ffc96b', 112, 58, 176, 26);
    for (let x = 112; x <= 288; x += 11) r('#4a3626', x, 58, 2, 28);
    r('#17191d', 104, 86, 192, 5);
    ovalo('#17191d', 196, 55, 118, 8);
    ovalo('#d9b27a', 196, 58, 108, 4);
    // faroles sobre la roca
    for (let i = 0; i < 34; i++) {
      const x = 124 + ((i * 29) % 96);
      const y = 100 + ((i * 41) % 86);
      r('#ffb84a', x, y, 3, 3);
      r('#fff3c0', x + 1, y + 1, 1, 1);
    }
    // cascada y laguna
    r('#4fb6cf', 188, 88, 22, 112);
    for (let i = 0; i < 46; i++) r(i % 3 ? '#8fe0ec' : '#e4fbff', 189 + ((i * 7) % 18), 90 + ((i * 31) % 104), 2, 9);
    r('#2b7a8c', 0, 196, 400, 29);
    ovalo('#cdf3f8', 199, 197, 22, 4);
    for (let i = 0; i < 30; i++) r('#6cc4d4', (i * 67) % 390, 200 + ((i * 7) % 12), 11, 1);
    // el muelle de piedra por donde llegan
    r('#6d665c', 0, 210, 400, 15);
    r('#8d857a', 0, 210, 400, 3);
  });
}

// La sala de arriba: ventanales redondos con la montaña y la cascada.
export function fondoRefugio(escena) {
  return lienzo(escena, 'final-refugio', 400, 225, (r, ovalo) => {
    ['#27384a', '#3d5668', '#5f7a80', '#93a293'].forEach((c, i) => r(c, 0, i * 40, 400, 41));
    for (let i = 0; i < 400; i++) {
      const y = 92 + Math.round(22 * Math.sin(i / 41) + 9 * Math.sin(i / 12));
      r('#2c4a4c', i, y, 1, 160 - y);
    }
    for (const x of [52, 340]) arbol(r, ovalo, x, 152, 90);
    r('#4fb6cf', 208, 70, 18, 82);
    for (let i = 0; i < 22; i++) r('#cdf6fb', 209 + ((i * 7) % 14), 72 + ((i * 29) % 72), 2, 7);
    for (let x = 0; x <= 400; x += 50) r('#3a2a20', x - 2, 0, 5, 152);
    r('#17191d', 0, 0, 400, 14);
    for (let x = 24; x < 400; x += 50) ovalo('#ffd98a', x, 17, 4, 4);
    r('#3a2a20', 0, 148, 400, 6);
    r('#a8764a', 0, 154, 400, 71);
    for (let y = 160; y < 225; y += 9) r('#94653d', 0, y, 400, 1);
    ovalo('#7b3b46', 180, 186, 150, 18);
  });
}

export function jaula(escena) {
  return lienzo(escena, 'final-jaula', 70, 110, (r) => {
    r('#4a4f57', 0, 0, 70, 7);
    r('#4a4f57', 0, 103, 70, 7);
    for (let x = 2; x < 70; x += 13) r('#9aa3ad', x, 7, 3, 96);
  });
}

// Toby (crema, una oreja parada y pañoleta), Chester (cocker dorado con su sandía) y
// Pancracio, el gato naranja.
export function mascota(escena, nombre) {
  if (nombre === 'pancracio') {
    return lienzo(escena, 'final-pancracio', 26, 22, (r) => {
      r('#e8872c', 6, 10, 14, 8);
      r('#e8872c', 1, 3, 3, 12);
      r('#e8872c', 3, 13, 5, 3);
      r('#e8872c', 15, 4, 9, 8);
      r('#e8872c', 15, 1, 3, 4);
      r('#e8872c', 21, 1, 3, 4);
      for (const x of [8, 12, 16]) r('#b8601a', x, 10, 2, 4);
      r('#1c3a1c', 17, 7, 2, 2);
      r('#1c3a1c', 21, 7, 2, 2);
      r('#ffd9b0', 19, 9, 2, 2);
      for (const x of [7, 11, 15, 18]) r('#c9701f', x, 18, 2, 4);
    });
  }
  const linea = '#3a2a1e';
  return lienzo(escena, 'final-' + nombre, 40, 46, (r, ovalo) => {
    // Óvalo con borde oscuro.
    const bola = (color, x, y, rx, ry) => {
      ovalo(linea, x, y, rx + 1, ry + 1);
      ovalo(color, x, y, rx, ry);
    };
    const toby = nombre === 'toby';
    const pelo = toby ? '#f2ead8' : '#e2b87a';
    const sombra = toby ? '#d9cbae' : '#c49255';
    // cola, cuerpo sentado y patas
    bola(sombra, 33, 36, 4, 3);
    bola(pelo, 20, 33, 12, 10);
    for (const x of [15, 25]) {
      r(linea, x - 4, 33, 8, 13);
      r(pelo, x - 3, 33, 6, 12);
      r(sombra, x - 1, 43, 1, 2);
    }
    if (toby) {
      // oreja derecha parada (rosada por dentro)
      r(linea, 27, 1, 9, 13);
      r('#dcbb8e', 28, 2, 7, 12);
      r('#eaaca4', 30, 4, 4, 8);
    }
    bola(pelo, 20, 16, 11, 12);
    if (toby) {
      bola('#d8b383', 9, 11, 4, 6); // oreja caída
    } else {
      // orejas largas y crespas
      for (const x of [7, 33]) {
        bola(sombra, x, 21, 5, 13);
        for (let y = 14; y < 32; y += 4) r('#a87840', x - 3 + (y % 8 ? 2 : 0), y, 3, 2);
      }
    }
    // hocico, ojos y nariz
    ovalo(toby ? '#fffaf0' : '#f6e8cc', 20, 22, 7, 6);
    for (const x of [13, 24]) {
      r(linea, x, 12, 4, 4);
      r(toby ? '#3a2618' : '#6a3a18', x + 1, 13, 2, 2);
      r('#ffffff', x + 1, 13, 1, 1);
    }
    r(linea, 17, 17, 7, 5);
    r(toby ? '#c4857c' : '#2a1c18', 18, 18, 5, 3);
    r(linea, 16, 24, 9, 2);
    if (toby) {
      r('#e86a6a', 19, 26, 3, 2);
      // pañoleta con huellitas
      for (let i = 0; i < 8; i++) r('#5c302c', 11 + i, 28 + i, 18 - i * 2, 1);
      for (const [c, x, y] of [['#e86a5a', 14, 29], ['#8ac46a', 19, 31], ['#f2d23c', 24, 29], ['#7ab8e0', 17, 33], ['#f2ead8', 21, 28], ['#e86a5a', 20, 34]]) r(c, x, y, 2, 1);
    } else {
      // la tajada de sandía en la boca
      r(linea, 10, 23, 21, 5);
      r('#e8584a', 11, 23, 8, 2);
      r('#f4f0c8', 11, 25, 19, 1);
      r('#7cbc4a', 11, 26, 19, 2);
      r('#ffffff', 17, 28, 2, 2);
      r('#ffffff', 23, 28, 2, 2);
    }
  });
}

// El televisor y el sofá visto desde atrás, con las dos cabezas.
export function fondoTele(escena) {
  return lienzo(escena, 'final-tele', 400, 225, (r, ovalo) => {
    r('#171a2e', 0, 0, 400, 225);
    for (let x = 0; x < 400; x += 26) r('#1c2038', x, 0, 9, 150);
    r('#07080f', 111, 16, 178, 104); // el televisor
    r('#14204a', 115, 20, 170, 96);
    ovalo('#2c5aa0', 200, 62, 34, 28);
    ovalo('#3f8f5a', 190, 56, 14, 12);
    ovalo('#3f8f5a', 212, 74, 12, 8);
    r('#c4202c', 115, 96, 170, 12);
    r('#ffffff', 140, 100, 120, 3);
    r('#3a2a20', 70, 126, 260, 6); // mueble
    r('#2a1f1a', 0, 150, 400, 75);
  });
}

export function sofa(escena) {
  return lienzo(escena, 'final-sofa', 300, 90, (r, ovalo) => {
    r('#7b3b46', 14, 14, 272, 76);
    r('#94505c', 14, 14, 272, 8);
    for (const x of [14, 286]) {
      ovalo('#7b3b46', x, 34, 14, 14);
      r('#7b3b46', x - 14, 34, 28, 56);
    }
    r('#6a303a', 148, 22, 4, 68);
  });
}

// Una cabeza vista desde atrás.
export function nuca(escena, nombre) {
  return lienzo(escena, 'final-nuca-' + nombre, 46, 56, (r, ovalo) => {
    if (nombre === 'mariana') {
      ovalo('#17121c', 23, 22, 21, 22);
      r('#17121c', 3, 22, 40, 34);
      ovalo('#6b4226', 23, 22, 19, 20);
      r('#6b4226', 5, 22, 36, 34);
      for (const x of [10, 19, 28, 36]) for (let y = 14; y < 54; y += 6) r('#80522f', x + (y % 12 ? 2 : 0), y, 2, 5);
    } else {
      r('#d9a57b', 17, 34, 12, 14);
      ovalo('#17121c', 23, 24, 20, 19);
      ovalo('#4f3018', 23, 24, 18, 17);
      for (let i = 0; i < 22; i++) r('#6b4226', 9 + ((i * 11) % 27), 11 + ((i * 7) % 24), 3, 2);
      r('#f2d23c', 8, 46, 30, 10);
    }
  });
}

export function corazon(escena) {
  if (escena.textures.exists('final-corazon')) return 'final-corazon';
  const t = escena.textures.createCanvas('final-corazon', 100, 90);
  const g = t.getContext();
  g.fillStyle = '#e0334a';
  g.beginPath();
  g.moveTo(50, 89);
  g.bezierCurveTo(-30, 40, 8, -18, 50, 20);
  g.bezierCurveTo(92, -18, 130, 40, 50, 89);
  g.fill();
  t.refresh();
  return 'final-corazon';
}
