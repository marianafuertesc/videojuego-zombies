// Dibujos de la playa, el edificio, el ascensor, la terraza y el vuelo (pixel art).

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

function cielo(r, ovalo, alto) {
  ['#4fb0ea', '#6fc2f0', '#90d3f4', '#b3e3f7', '#d5f0fa'].forEach((c, i) => r(c, 0, (i * alto) / 5, 400, alto / 5 + 1));
  for (const [x, y] of [[50, 30], [190, 52], [330, 24]]) {
    ovalo('#ffffff', x, y, 26, 8);
    ovalo('#ffffff', x + 14, y - 6, 16, 8);
  }
}

export function fondoPlaya(escena) {
  return lienzo(escena, 'torre-playa', 400, 225, (r, ovalo) => {
    cielo(r, ovalo, 100);
    ovalo('#fff3b0', 350, 40, 16, 16);
    r('#2b8fc4', 0, 100, 400, 50);
    for (let i = 0; i < 40; i++) r('#bfe9f8', (i * 67) % 390, 104 + ((i * 13) % 42), 10, 1);
    r('#e8cf94', 0, 148, 400, 77); // arena
    r('#fff6dc', 0, 146, 400, 3);
    for (let i = 0; i < 70; i++) r('#cfae70', (i * 43) % 397, 154 + ((i * 19) % 68), 2, 2);
    // camino de tablas hacia el muelle
    for (let x = 96; x < 280; x += 12) r('#b98d5c', x, 186, 10, 16);
    // muelle
    for (let x = 272; x < 400; x += 28) r('#5a331a', x, 184, 6, 40);
    r('#a8672f', 264, 178, 136, 12);
    for (let x = 264; x < 400; x += 10) r('#7a4a22', x, 178, 1, 12);
    r('#5a331a', 264, 190, 136, 3);
    // palmas
    for (const x of [30, 232]) {
      r('#7a4a22', x, 96, 6, 70);
      for (const [dx, dy] of [[-22, 6], [-14, -8], [0, -13], [14, -8], [22, 6]]) ovalo('#2f8a4a', x + 3 + dx / 2, 94 + dy / 2, 14, 4);
    }
  });
}

// El edificio de 20 pisos es más alto que la pantalla: se recorre de abajo hacia arriba.
export function fondoEdificio(escena) {
  return lienzo(escena, 'torre-edificio', 400, 560, (r, ovalo) => {
    cielo(r, ovalo, 420);
    r('#8fb3c9', 0, 420, 400, 120);
    for (const [x, h] of [[8, 90], [52, 140], [330, 120], [370, 75]]) r('#7598b0', x, 540 - h, 34, h);
    r('#33465f', 168, 74, 164, 466); // la torre
    r('#4a6285', 174, 80, 152, 460);
    for (let piso = 0; piso < 20; piso++) {
      const y = 82 + piso * 22;
      for (let col = 0; col < 7; col++) {
        r((piso * 3 + col) % 5 === 0 ? '#ffe9a3' : '#a9d8f0', 180 + col * 21, y, 15, 15);
        r('#d8f1fc', 182 + col * 21, y + 2, 3, 9);
      }
      r('#33465f', 174, y + 18, 152, 2);
    }
    r('#1f2d42', 160, 66, 180, 10);
    r('#c3ccd8', 248, 30, 4, 36); // antena
    ovalo('#e0332b', 250, 28, 4, 4);
    r('#1f2d42', 220, 500, 60, 40); // entrada
    r('#e3b84b', 214, 494, 72, 7);
    r('#bfe9f8', 224, 506, 25, 34);
    r('#bfe9f8', 251, 506, 25, 34);
    r('#9aa3ad', 0, 540, 400, 20);
    r('#6d757f', 0, 548, 400, 12);
  });
}

export function fondoAscensor(escena) {
  return lienzo(escena, 'torre-ascensor', 400, 225, (r) => {
    r('#6f7884', 0, 0, 400, 225);
    for (let x = 0; x < 400; x += 25) r('#7d8794', x, 0, 10, 225);
    r('#e3b84b', 0, 0, 400, 5);
    for (const x of [60, 190, 320]) r('#fff6d8', x, 6, 30, 5);
    r('#3a414b', 128, 34, 144, 150); // puertas
    r('#aab3bf', 132, 38, 67, 146);
    r('#aab3bf', 201, 38, 67, 146);
    r('#c9d1db', 138, 44, 6, 134);
    r('#c9d1db', 207, 44, 6, 134);
    r('#17121c', 168, 14, 64, 18); // indicador de piso
    r('#e3b84b', 0, 112, 128, 4); // pasamanos
    r('#e3b84b', 272, 112, 128, 4);
    r('#4a525e', 0, 182, 400, 43);
    for (let x = 0; x < 400; x += 40) r('#565f6c', x, 182, 20, 43);
    r('#2a3038', 288, 52, 34, 82); // botonera
    for (let i = 0; i < 10; i++) r('#c9d1db', 294 + (i % 2) * 14, 60 + Math.floor(i / 2) * 14, 8, 8);
  });
}

export function fondoTerraza(escena) {
  return lienzo(escena, 'torre-terraza', 400, 225, (r, ovalo) => {
    cielo(r, ovalo, 150);
    for (let i = 0; i < 16; i++) r(i % 2 ? '#7598b0' : '#8fb3c9', i * 26, 120 + ((i * 17) % 34), 22, 60);
    r('#5b636f', 0, 160, 400, 65);
    r('#c3ccd8', 0, 156, 400, 5);
    for (let x = 8; x < 400; x += 26) r('#c3ccd8', x, 140, 3, 18);
    r('#c3ccd8', 0, 140, 400, 3);
    ovalo('#444b56', 290, 196, 90, 22);
    ovalo('#ffd54a', 290, 196, 80, 19);
    ovalo('#444b56', 290, 196, 74, 16);
    for (const [x, y, w, h] of [[272, 186, 7, 20], [301, 186, 7, 20], [272, 193, 36, 6]]) r('#ffffff', x, y, w, h);
    r('#2a3038', 10, 92, 62, 92); // salida del ascensor
    r('#aab3bf', 18, 104, 46, 80);
    r('#2a3038', 40, 104, 2, 80);
  });
}

// El helicóptero (mira a la derecha). El aspa va aparte para que gire.
export function helicoptero(escena) {
  return lienzo(escena, 'torre-helicoptero', 150, 70, (r, ovalo) => {
    r('#8e1f2a', 8, 24, 60, 8); // cola
    r('#c8313c', 2, 10, 10, 24);
    ovalo('#17121c', 92, 34, 40, 23);
    ovalo('#c8313c', 92, 34, 38, 21);
    ovalo('#9fd8f5', 112, 28, 17, 13); // cabina
    ovalo('#e4f6ff', 117, 23, 5, 3);
    r('#f4ecdc', 58, 38, 50, 4);
    r('#5a141c', 78, 26, 18, 28); // puerta
    r('#c3ccd8', 89, 6, 4, 10); // eje del aspa
    for (const x of [74, 108]) r('#3a414b', x, 54, 3, 10);
    r('#3a414b', 60, 63, 68, 4);
  });
}

export function fondoMontanas(escena) {
  return lienzo(escena, 'torre-montanas', 400, 225, (r, ovalo) => {
    cielo(r, ovalo, 170);
    ovalo('#fff3b0', 340, 36, 18, 18);
    const cerro = (color, cx, base, ancho, alto) => {
      for (let i = 0; i < alto; i++) r(color, cx - (ancho * i) / alto, base - alto + i, (2 * ancho * i) / alto + 1, 1);
    };
    cerro('#8ba6c8', 80, 180, 130, 90);
    cerro('#7b95bd', 300, 180, 150, 110);
    cerro('#5c8f74', 190, 205, 150, 95);
    cerro('#4a7d62', 380, 215, 140, 100);
    cerro('#3d6d52', 30, 225, 140, 80);
    r('#2f5a42', 0, 205, 400, 20);
    for (let x = 4; x < 400; x += 17) ovalo('#376b4c', x, 205 + ((x * 7) % 9), 10, 7);
  });
}
