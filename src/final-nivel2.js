// La escena final del Nivel 2: salen por la alcantarilla junto a la camioneta, abren la
// puerta de atrás, sacan la maleta y se ven las armas.
// El fondo es provisional (la imagen del campus) hasta tener el definitivo.

const ANCHO = 400;
const ALTO = 225;

// La camioneta (tipo Fortuner), de lado, mirando a la DERECHA: la puerta de atrás queda a la izquierda.
function crearCamioneta(escena) {
  if (escena.textures.exists('fortuner')) return;
  const t = escena.textures.createCanvas('fortuner', 200, 92);
  const c = t.getContext();
  const forma = (color, puntos) => {
    c.fillStyle = color;
    c.beginPath();
    puntos.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fill();
  };
  const r = (color, x, y, w, h) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const carroceria = [[6, 70], [6, 36], [12, 12], [22, 7], [118, 7], [132, 12], [152, 34], [186, 40], [196, 47], [197, 70]];
  forma('#14171b', carroceria.map(([x, y]) => [x + (x < 100 ? -2 : 2), y + (y < 40 ? -2 : 2)]));
  forma('#f3f5f7', carroceria);
  r('#ffffff', 22, 9, 96, 3); // brillo del techo
  r('#d5dadf', 8, 48, 188, 3); // línea de la puerta
  r('#c3c9cf', 6, 62, 191, 8);
  // barras del techo
  r('#23272c', 30, 2, 78, 2);
  for (const x of [34, 68, 102]) r('#23272c', x, 3, 3, 5);
  // vidrios (con el quiebre del pilar de atrás, como en una Fortuner)
  forma('#1d2b3a', [[17, 33], [22, 14], [42, 13], [36, 33]]);
  forma('#1d2b3a', [[41, 33], [47, 13], [78, 13], [78, 33]]);
  forma('#1d2b3a', [[83, 13], [116, 13], [126, 17], [144, 33], [83, 33]]);
  for (const x of [52, 92]) forma('#5d7f9d', [[x, 31], [x + 12, 15], [x + 18, 15], [x + 6, 31]]);
  r('#14171b', 80, 13, 1, 54); // cortes de las puertas
  r('#14171b', 38, 34, 1, 28);
  r('#14171b', 142, 36, 1, 30);
  r('#9aa3ab', 66, 39, 9, 3); // manijas
  r('#9aa3ab', 126, 39, 9, 3);
  forma('#23272c', [[142, 30], [150, 30], [152, 37], [143, 37]]); // espejo
  r('#d8242c', 6, 38, 5, 14); // stop
  r('#ffb0a0', 7, 39, 2, 5);
  forma('#dfefff', [[182, 42], [195, 48], [195, 52], [180, 47]]); // farola
  r('#23272c', 188, 55, 9, 8); // parrilla
  r('#c9d0d6', 188, 57, 9, 1);
  r('#c9d0d6', 188, 60, 9, 1);
  r('#23272c', 46, 70, 100, 5); // estribo
  r('#8d969e', 46, 70, 100, 1);
  for (const x of [34, 160]) {
    const circulo = (color, radio) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, 70, radio, 0, Math.PI * 2);
      c.fill();
    };
    circulo('#1b1e22', 22); // guardabarros
    circulo('#08090a', 19);
    circulo('#2b2e33', 17);
    circulo('#c9d0d6', 11);
    c.strokeStyle = '#59616a';
    c.lineWidth = 3;
    for (let a = 0; a < 6; a++) {
      c.beginPath();
      c.moveTo(x, 70);
      c.lineTo(x + Math.cos(a * 1.047) * 10, 70 + Math.sin(a * 1.047) * 10);
      c.stroke();
    }
    circulo('#eef2f5', 3);
  }
  t.refresh();
}

// El dibujo de cada arma, grande, para el primer plano de la maleta.
const ARMAS_MALETA = {
  espada(g, x, y) {
    g.fillStyle(0xe6edf2).fillRect(x - 4, y - 36, 8, 52).fillTriangle(x - 4, y - 36, x + 4, y - 36, x, y - 46);
    g.fillStyle(0x9fb0bd).fillRect(x, y - 36, 2, 52);
    g.fillStyle(0xd9a521).fillRect(x - 14, y + 16, 28, 5);
    g.fillStyle(0x6b3b1f).fillRect(x - 3, y + 21, 6, 18);
    g.fillStyle(0xd9a521).fillCircle(x, y + 42, 4);
  },
  escopeta(g, x, y) {
    g.fillStyle(0x8a5a2e).fillTriangle(x - 34, y + 14, x - 34, y - 4, x - 10, y - 4);
    g.fillStyle(0x3a4046).fillRect(x - 14, y - 8, 20, 12);
    g.fillStyle(0x8b959d).fillRect(x + 6, y - 8, 30, 5).fillRect(x + 6, y - 1, 24, 4);
    g.fillStyle(0x8a5a2e).fillRect(x + 8, y + 1, 14, 6);
    g.fillStyle(0x23272c).fillRect(x - 8, y + 4, 6, 8);
  },
  pistola(g, x, y) {
    g.fillStyle(0x8b959d).fillRect(x - 18, y - 12, 36, 10);
    g.fillStyle(0xc9d0d6).fillRect(x - 18, y - 12, 36, 2);
    g.fillStyle(0x3a4046).fillRect(x - 16, y - 2, 24, 5).fillRect(x - 14, y + 3, 11, 18);
    g.fillStyle(0x23272c).fillRect(x - 2, y + 3, 7, 7);
  },
  bate(g, x, y) {
    g.lineStyle(10, 0xc78f4e).lineBetween(x - 4, y + 6, x + 18, y - 36);
    g.lineStyle(5, 0xc78f4e).lineBetween(x - 18, y + 34, x - 2, y + 4);
    g.lineStyle(7, 0x23272c).lineBetween(x - 20, y + 38, x - 12, y + 23);
  },
};

export function escenaFinal(escena) {
  crearCamioneta(escena);
  const fijo = (o, profundidad) => o.setScrollFactor(0).setDepth(profundidad);
  const letra = (x, y, texto, tam, color = '#ffffff', fondo) =>
    fijo(
      escena.add
        .text(x, y, texto, { fontFamily: 'monospace', fontSize: `${tam}px`, color, backgroundColor: fondo, padding: { x: 5, y: 3 }, align: 'center', wordWrap: { width: 370 } })
        .setOrigin(0.5),
      60
    );
  const despues = (ms, hacer) => escena.time.delayedCall(ms, hacer);

  const SUELO = 200;
  fijo(escena.add.rectangle(0, 0, ANCHO, ALTO, 0x6fb4e8).setOrigin(0), 40);
  fijo(escena.add.image(ANCHO / 2, SUELO, 'campus').setDisplaySize(500, 282).setOrigin(0.5, 0.815), 41);
  fijo(escena.add.rectangle(0, SUELO - 6, ANCHO, ALTO - SUELO + 6, 0x55575c).setOrigin(0), 42);
  for (let x = 10; x < ANCHO; x += 80) fijo(escena.add.rectangle(x, SUELO + 14, 40, 3, 0xf2f2f2).setOrigin(0), 43);
  fijo(escena.add.ellipse(52, SUELO + 4, 52, 12, 0x08090a), 44); // la alcantarilla

  // La camioneta (x1,5) y lo que hay dentro del baúl.
  const carroX = 100;
  const carroY = SUELO + 4 - 92 * 1.5;
  const baul = fijo(escena.add.graphics(), 46).setVisible(false);
  baul.fillStyle(0x16181c).fillPoints(
    [[9, 55], [15, 19], [36, 19], [36, 64], [28, 72], [9, 72]].map(([x, y]) => ({ x: carroX + x * 1.5, y: carroY + y * 1.5 })),
    true
  );
  fijo(escena.add.image(carroX, carroY, 'fortuner').setOrigin(0).setScale(1.5), 45);
  // La puerta de atrás: gira hacia arriba desde su bisagra, en el techo.
  const puerta = escena.add.graphics();
  puerta.fillStyle(0x14171b).fillRect(-5, -2, 12, 62);
  puerta.fillStyle(0xf3f5f7).fillRect(-3, 0, 8, 58);
  puerta.fillStyle(0x1d2b3a).fillRect(-3, 6, 4, 22);
  puerta.fillStyle(0xd8242c).fillRect(-3, 40, 6, 12);
  puerta.setPosition(carroX + 14, carroY + 18);
  fijo(puerta, 47).setVisible(false);

  const persona = (nombre, x) => fijo(escena.add.sprite(x, SUELO + 40, nombre, 0).setOrigin(0.5, 1).setScale(8 / 3).setFlipX(true), 48).setVisible(false);
  const quienes = [persona('camilo', 52), persona('mariana', 52)];

  // 1) Salen uno por uno de la alcantarilla.
  quienes.forEach((p, i) =>
    despues(600 + i * 900, () => {
      p.setVisible(true);
      escena.tweens.add({
        targets: p,
        y: SUELO + 4,
        duration: 600,
        ease: 'Back.easeOut',
        onComplete: () => escena.tweens.add({ targets: p, x: i === 0 ? 80 : 40, duration: 500 }),
      });
    })
  );
  let saludo;
  despues(1900, () => (saludo = letra(ANCHO / 2, 20, '¡Llegamos al F! Ahí está la camioneta de mi papá.', 9, '#111111', '#ffffff')));

  // 2) Se abre la puerta de atrás.
  despues(3800, () => {
    baul.setVisible(true);
    puerta.setVisible(true);
    escena.tweens.add({ targets: puerta, angle: 112, duration: 900, ease: 'Back.easeOut' });
  });

  // 3) Sale la maleta.
  despues(5200, () => {
    const maleta = escena.add.graphics();
    maleta.fillStyle(0x14171b).fillRect(-22, -20, 44, 22);
    maleta.fillStyle(0x3d5a34).fillRect(-20, -18, 40, 18);
    maleta.fillStyle(0x2a3f24).fillRect(-20, -10, 40, 3);
    maleta.fillStyle(0xd9a521).fillRect(-6, -12, 12, 7);
    maleta.lineStyle(2, 0x14171b).strokeRect(-8, -26, 16, 7);
    fijo(maleta, 49).setPosition(carroX + 26, carroY + 100);
    escena.tweens.add({ targets: maleta, x: 118, y: SUELO + 6, duration: 900, ease: 'Bounce.easeOut' });
  });

  // 4) Primer plano: la maleta abierta, con las armas apareciendo una por una.
  despues(7000, () => {
    saludo.destroy();
    fijo(escena.add.rectangle(0, 0, ANCHO, ALTO, 0x000000, 0.75).setOrigin(0), 52);
    const caja = fijo(escena.add.graphics(), 53);
    caja.fillStyle(0x14171b).fillRect(18, 34, 364, 156);
    caja.fillStyle(0x3d5a34).fillRect(22, 38, 356, 148);
    caja.fillStyle(0x1f1f24).fillRect(32, 48, 336, 128);
    caja.fillStyle(0x2c2c33);
    for (let x = 36; x < 362; x += 12) caja.fillRect(x, 52, 6, 120);
    letra(ANCHO / 2, 18, 'LA MALETA DEL PAPÁ DE MARIANA', 11, '#ffd54a');
    Object.entries(ARMAS_MALETA).forEach(([nombre, dibujar], i) =>
      despues(400 + i * 700, () => {
        const x = 76 + i * 83;
        const g = fijo(escena.add.graphics(), 54);
        dibujar(g, x, 108);
        g.setAlpha(0);
        escena.tweens.add({ targets: g, alpha: 1, duration: 300 });
        letra(x, 164, nombre[0].toUpperCase() + nombre.slice(1), 8);
      })
    );
    despues(3600, () => letra(ANCHO / 2, 208, `¡Nivel 2 superado!  Zombis y ratas eliminados: ${escena.zombiesEliminados}`, 9, '#111111', '#ffffff'));
  });
}
