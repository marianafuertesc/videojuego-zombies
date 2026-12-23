import { sonar } from './sonidos.js';
import Phaser from 'phaser';

import { globoPixel, ESCALA_GLOBO } from './globo-pixel.js';

// La escena final del Nivel 2: salen por la alcantarilla junto a la camioneta, abren la
// puerta de atrás, sacan la maleta y se ven las armas.
// El fondo es tu imagen del parqueadero (public/assets/niveles2/final.webp).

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
  ametralladora(g, x, y) {
    g.fillStyle(0x23272c).fillTriangle(x - 38, y + 10, x - 38, y - 8, x - 18, y - 4); // culata
    g.fillStyle(0x3a4046).fillRect(x - 20, y - 10, 36, 14);
    g.fillStyle(0x8b959d).fillRect(x - 20, y - 10, 36, 3).fillRect(x + 16, y - 7, 22, 6);
    g.fillStyle(0x23272c).fillRect(x + 36, y - 9, 5, 10).fillRect(x - 6, y - 15, 14, 5);
    g.fillRect(x - 14, y + 4, 8, 14); // empuñadura
    g.fillStyle(0x4a5238).fillCircle(x + 4, y + 16, 12); // tambor de balas
    g.fillStyle(0xd9a521);
    for (let i = 0; i < 5; i++) g.fillRect(x + 14 + i * 4, y + 6 + i, 3, 8);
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

// 1) Por dentro del pozo: suben la escalera y corren la tapa.
function subirEscalera(escena, alSalir) {
  const piezas = [];
  const fijo = (o, profundidad) => {
    piezas.push(o.setScrollFactor(0).setDepth(profundidad));
    return o;
  };
  const centro = ANCHO / 2;
  const g = fijo(escena.add.graphics(), 40);
  g.fillStyle(0x161c1b).fillRect(0, 0, ANCHO, ALTO);
  for (let y = 0; y < ALTO; y += 12) {
    for (let x = -(y % 24); x < ANCHO; x += 24) g.fillStyle((x + y) % 5 ? 0x34433f : 0x3b4b45).fillRect(x, y, 23, 11);
  }
  // El tubo por donde suben, gris como el andén.
  g.fillStyle(0x4f5552).fillRect(centro - 55, 0, 110, ALTO);
  for (let y = 46; y < ALTO; y += 16) g.fillStyle(0x6b736f).fillRect(centro - 50, y, 100, 14);
  g.fillStyle(0xaab2a8).fillRect(centro - 58, 0, 5, ALTO).fillRect(centro + 53, 0, 5, ALTO);
  g.fillStyle(0x111111).fillRect(centro - 25, 30, 8, ALTO).fillRect(centro + 17, 30, 8, ALTO);
  for (let y = 40; y < ALTO; y += 18) {
    g.fillStyle(0x111111).fillRect(centro - 19, y - 1, 38, 7);
    g.fillStyle(0xd9954a).fillRect(centro - 18, y, 36, 4);
  }
  // Arriba: la calle, el cielo (que se ve cuando corren la tapa) y la tapa.
  g.fillStyle(0x7b837c).fillRect(0, 0, ANCHO, 30);
  g.fillStyle(0xaab2a8).fillRect(0, 26, ANCHO, 4);
  g.fillStyle(0x9fd8ff).fillRect(centro - 42, 0, 84, 30);
  const luz = fijo(escena.add.triangle(centro, 30, 42, 0, 126, 0, 168, ALTO, 0xfff6c0, 0.22).setOrigin(0, 0).setPosition(centro - 84, 30), 43).setAlpha(0);
  const tapa = fijo(escena.add.graphics(), 44);
  tapa.fillStyle(0x101214).fillRect(-46, -16, 92, 32);
  tapa.fillStyle(0x5d666e).fillRect(-43, -13, 86, 26);
  for (let x = -34; x < 36; x += 14) tapa.fillStyle(0x23272c).fillRect(x, -9, 6, 18);
  tapa.setPosition(centro, 15);

  const subir = (nombre, x, espera, hasta) => {
    const p = fijo(escena.add.sprite(x, ALTO + 90, `${nombre}_poses`, 1).setOrigin(0.5, 1).setScale(8 / 3), 42);
    let lado = false;
    const paso = escena.time.addEvent({ delay: 180, loop: true, callback: () => { p.setFlipX((lado = !lado)); sonar('escalon', 150); } });
    escena.tweens.add({ targets: p, y: hasta, delay: espera, duration: 2300, onComplete: () => paso.remove() });
    return p;
  };
  const arriba = subir(escena.jugadores[0].nombre, centro, 0, 112);
  subir(escena.jugadores[0].nombre === 'camilo' ? 'mariana' : 'camilo', centro, 450, 190);

  // Empujan la tapa (tiembla) y la corren hacia un lado: entra la luz.
  escena.time.delayedCall(2500, () => {
    escena.tweens.add({ targets: tapa, y: 9, duration: 90, yoyo: true, repeat: 3 });
    escena.tweens.add({ targets: arriba, y: 106, duration: 90, yoyo: true, repeat: 3 });
  });
  escena.time.delayedCall(3300, () => {
    sonar('tapa');
    escena.tweens.add({ targets: tapa, x: centro + 98, duration: 800, ease: 'Sine.easeInOut' });
    escena.tweens.add({ targets: luz, alpha: 1, duration: 800 });
  });
  escena.time.delayedCall(4500, () => {
    const c = escena.cameras.main;
    c.fadeOut(400, 0, 0, 0);
    c.once('camerafadeoutcomplete', () => {
      piezas.forEach((p) => p.destroy());
      c.resetFX();
      c.fadeIn(400, 0, 0, 0);
      alSalir();
    });
  });
}

export function escenaFinal(escena) {
  crearCamioneta(escena);
  subirEscalera(escena, () => afuera(escena));
}

// 2) Ya afuera: salen por la alcantarilla y ahí está la camioneta.
function afuera(escena) {
  const fijo = (o, profundidad) => o.setScrollFactor(0).setDepth(profundidad);
  const letra = (x, y, texto, tam, color = '#ffffff', fondo) =>
    fijo(
      escena.add
        .text(x, y, texto, { fontFamily: 'monospace', fontSize: `${tam}px`, color, backgroundColor: fondo, padding: { x: 5, y: 3 }, align: 'center', wordWrap: { width: 370 } })
        .setOrigin(0.5),
      60
    );
  const despues = (ms, hacer) => escena.time.delayedCall(ms, hacer);

  const SUELO = 204;
  escena.textures.get('final').setFilter(Phaser.Textures.FilterMode.LINEAR);
  fijo(escena.add.image(0, 0, 'final').setOrigin(0).setDisplaySize(ANCHO, ALTO), 40);
  fijo(escena.add.ellipse(52, SUELO + 4, 52, 12, 0x08090a), 44); // la alcantarilla
  fijo(escena.add.ellipse(14, SUELO + 8, 34, 9, 0x5d666e).setStrokeStyle(2, 0x101214), 44); // la tapa corrida
  // Lo que esté por debajo del piso no se ve: así parece que salen del hueco.
  const hueco = escena.make.graphics({ add: false }).setScrollFactor(0);
  hueco.fillStyle(0xffffff).fillRect(0, 0, ANCHO, SUELO + 6);
  const mascara = hueco.createGeometryMask();

  // La camioneta (x1,5) y lo que hay dentro del baúl.
  const carroX = 100;
  const carroY = SUELO + 4 - 92 * 1.5;
  // El interior del baúl (se ve al abrir): tapizado, silla de atrás, luz y cosas guardadas.
  const baul = fijo(escena.add.graphics(), 46).setVisible(false);
  const punto = ([x, y]) => ({ x: carroX + x * 1.5, y: carroY + y * 1.5 });
  const zona = (color, puntos) => baul.fillStyle(color).fillPoints(puntos.map(punto), true);
  zona(0x14171b, [[8, 55], [14, 17], [38, 17], [38, 65], [30, 74], [8, 74]]); // marco
  zona(0x8b929a, [[10, 55], [16, 19], [36, 19], [36, 64], [28, 72], [10, 72]]); // tapizado
  zona(0xa9b0b7, [[16, 19], [36, 19], [36, 23], [15, 23]]); // techo
  zona(0x4a4f57, [[27, 29], [36, 29], [36, 60], [27, 60]]); // silla de atrás
  zona(0x5d636c, [[28, 31], [35, 31], [35, 42], [28, 42]]);
  zona(0x3d4147, [[29, 23], [34, 23], [34, 29], [29, 29]]); // apoyacabeza
  zona(0x5b5f66, [[10, 60], [36, 60], [28, 72], [10, 72]]); // piso del baúl
  zona(0xfff3b0, [[20, 20], [27, 20], [27, 22], [20, 22]]); // lamparita
  zona(0xc23a2b, [[13, 50], [20, 50], [20, 60], [13, 60]]); // botiquín
  zona(0xffffff, [[15, 54], [18, 54], [18, 56], [15, 56]]);
  zona(0xb8864e, [[20, 46], [27, 46], [27, 60], [20, 60]]); // caja
  zona(0x8a5f30, [[20, 51], [27, 51], [27, 53], [20, 53]]);
  fijo(escena.add.image(carroX, carroY, 'fortuner').setOrigin(0).setScale(1.5), 45);
  // La puerta de atrás: gira hacia arriba desde su bisagra, en el techo.
  const puerta = escena.add.graphics();
  puerta.fillStyle(0x14171b).fillRect(-5, -2, 12, 62);
  puerta.fillStyle(0xf3f5f7).fillRect(-3, 0, 8, 58);
  puerta.fillStyle(0x1d2b3a).fillRect(-3, 6, 4, 22);
  puerta.fillStyle(0xd8242c).fillRect(-3, 40, 6, 12);
  puerta.setPosition(carroX + 14, carroY + 18);
  fijo(puerta, 47).setVisible(false);

  const persona = (nombre, x) => fijo(escena.add.sprite(x, SUELO + 85, nombre, 0).setOrigin(0.5, 1).setScale(8 / 3).setFlipX(true), 48).setVisible(false);
  const quienes = [persona('camilo', 52), persona('mariana', 52)];
  quienes.forEach((p) => p.setMask(mascara));

  // 1) Salen uno por uno de la alcantarilla.
  quienes.forEach((p, i) =>
    despues(600 + i * 900, () => {
      p.setVisible(true);
      escena.tweens.add({
        targets: p,
        y: SUELO + 4,
        duration: 700,
        onComplete: () => {
          p.clearMask();
          escena.tweens.add({ targets: p, x: i === 0 ? 80 : 40, duration: 500 });
        },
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
  let maleta;
  despues(5200, () => {
    maleta = escena.add.graphics();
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
    const plano = []; // todo lo del primer plano, para quitarlo después
    const guardar = (o) => {
      plano.push(o);
      return o;
    };
    guardar(fijo(escena.add.rectangle(0, 0, ANCHO, ALTO, 0x000000, 0.75).setOrigin(0), 52));
    const caja = guardar(fijo(escena.add.graphics(), 53));
    caja.fillStyle(0x14171b).fillRect(18, 34, 364, 156);
    caja.fillStyle(0x3d5a34).fillRect(22, 38, 356, 148);
    caja.fillStyle(0x1f1f24).fillRect(32, 48, 336, 128);
    caja.fillStyle(0x2c2c33);
    for (let x = 36; x < 362; x += 12) caja.fillRect(x, 52, 6, 120);
    guardar(letra(ANCHO / 2, 18, 'LA MALETA DEL PAPÁ DE MARIANA', 11, '#ffd54a'));
    Object.entries(ARMAS_MALETA).forEach(([nombre, dibujar], i) =>
      despues(400 + i * 700, () => {
        const x = 80 + i * 82;
        const g = guardar(fijo(escena.add.graphics(), 54));
        dibujar(g, x, 108);
        sonar('recoger');
        g.setAlpha(0);
        escena.tweens.add({ targets: g, alpha: 1, duration: 300 });
        guardar(letra(x, 164, nombre[0].toUpperCase() + nombre.slice(1), 8));
      })
    );

    // 5) Se cierra la tapa de la maleta.
    despues(4600, () => {
      const tapa = guardar(fijo(escena.add.graphics(), 70));
      tapa.fillStyle(0x14171b).fillRect(-182, 0, 364, 156);
      tapa.fillStyle(0x3d5a34).fillRect(-178, 4, 356, 148);
      tapa.fillStyle(0x2a3f24).fillRect(-178, 70, 356, 14);
      tapa.fillStyle(0xd9a521).fillRect(-90, 136, 30, 14).fillRect(60, 136, 30, 14);
      tapa.setPosition(ANCHO / 2, 34).setScale(1, 0);
      sonar('puerta');
      escena.tweens.add({
        targets: tapa,
        scaleY: 1,
        duration: 600,
        ease: 'Bounce.easeOut',
        onComplete: () =>
          despues(700, () => {
            plano.forEach((o) => o.destroy());
            alCarro();
          }),
      });
    });
  });

  // 6) Mariana da la orden y se suben.
  function alCarro() {
    const [camilo, mariana] = [quienes[0], quienes[1]];
    camilo.setFlipX(false); // Camilo mira hacia Mariana
    const decirle = (texto, ms) => {
      sonar('voz');
      const globo = fijo(globoPixel(escena, texto), 65);
      globo.setPosition(mariana.x, mariana.y - 76).setScale(0);
      escena.tweens.add({ targets: globo, scale: ESCALA_GLOBO, duration: 250, ease: 'Back.easeOut' });
      despues(ms, () => globo.destroy());
    };
    decirle('¡Súbete al carro!', 1800);
    despues(2000, () => {
      camilo.setFlipX(true);
      // Camilo se lleva la maleta consigo (las armas se van en el carro).
      escena.tweens.add({ targets: maleta, x: 205, y: SUELO - 12, delay: 400, duration: 1300, onComplete: () => maleta.setVisible(false) });
      // Se cierra la puerta de atrás y cada uno camina hasta la suya.
      escena.tweens.add({
        targets: puerta,
        angle: 0,
        duration: 500,
        onComplete: () => {
          sonar('puerta');
          puerta.setVisible(false);
          baul.setVisible(false);
        },
      });
      quienes.forEach((p, i) => {
        const paso = escena.time.addEvent({ delay: 160, loop: true, callback: () => p.setFrame((p.frame.name + 1) % 4) });
        escena.tweens.add({
          targets: p,
          x: i === 0 ? 205 : 290, // Camilo atrás, Mariana al volante
          y: SUELO - 12,
          delay: 400,
          duration: 1300,
          onComplete: () => {
            paso.remove();
            escena.tweens.add({ targets: p, alpha: 0, duration: 300 }); // ya está adentro
          },
        });
      });
    });
    despues(3700, () => sonar('motorEnciende'));
    despues(4800, () => sonar('victoria'));
    despues(4800, () => letra(ANCHO / 2, 30, `¡Nivel 2 superado!  Zombis y ratas eliminados: ${escena.zombiesEliminados}`, 9, '#111111', '#ffffff'));
    // Unos segundos para leerlo y empieza el Nivel 3, dentro del carro.
    despues(8000, () => {
      const c = escena.cameras.main;
      c.fadeOut(500, 0, 0, 0);
      c.once('camerafadeoutcomplete', () => escena.scene.start('Nivel3', { vidas: escena.vidas }));
    });
  }
}
