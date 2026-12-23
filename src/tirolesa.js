// El cierre del Nivel 5: salen por la ventana del apartamento y se van en tirolesa por
// encima del parque y de la carretera de dos carriles hasta KFC.
import Phaser from 'phaser';
import { sonar } from './sonidos.js';

const ANCHO = 400;
const ALTO = 225;
const ZOOM = 3;
const SUELO = 190;
const ESCALA = 2.2;
// El cable va desde la ventana del piso 7 hasta un poste junto al KFC.
const INICIO = { x: 88, y: 40 };
const FIN = { x: 288, y: 100 };

// Un punto del cable: k va de 0 (la ventana) a 1 (el poste). En la mitad cuelga un poquito.
const cable = (k) => ({
  x: Phaser.Math.Linear(INICIO.x, FIN.x, k),
  y: Phaser.Math.Linear(INICIO.y, FIN.y, k) + Math.sin(Math.PI * k) * 8,
});

export default class EscenaTirolesa extends Phaser.Scene {
  constructor() {
    super('Tirolesa');
  }

  preload() {
    for (const n of ['mariana', 'camilo']) {
      this.load.spritesheet(n, `assets/personajes/${n}_caminar.png`, { frameWidth: 32, frameHeight: 32 });
    }
    this.load.spritesheet('zombi', 'assets/personajes/zombi.png', { frameWidth: 34, frameHeight: 38 });
  }

  create() {
    this.cameras.main.setOrigin(0, 0).setZoom(ZOOM).fadeIn(700, 0, 0, 0);
    this.paisaje();
    this.zombis();
    this.viajeros = ['mariana', 'camilo'].map((nombre, i) => this.viajar(nombre, 1200 + i * 1300));
    this.time.delayedCall(12500, () => this.ganar());
  }

  letras(x, y, texto, tam, color) {
    return this.add.text(x, y, texto, { fontFamily: 'monospace', fontSize: `${tam}px`, color, resolution: ZOOM, align: 'center' }).setOrigin(0.5);
  }

  paisaje() {
    const g = this.add.graphics();
    [0x6fb6ee, 0x83c2f2, 0x9ad0f5, 0xb4def7, 0xcdeaf8].forEach((c, i) => g.fillStyle(c).fillRect(0, i * 36, ANCHO, 36));
    g.fillStyle(0x6c9a5a).fillRect(0, 176, ANCHO, 49); // pasto
    // Edificios lejanos.
    for (const [x, alto] of [[96, 50], [128, 72], [160, 40], [232, 60], [262, 44], [352, 76]]) {
      g.fillStyle(0x93a8c4).fillRect(x, 176 - alto, 28, alto);
      g.fillStyle(0xb9cbe0);
      for (let y = 182 - alto; y < 164; y += 12) g.fillRect(x + 5, y, 6, 6).fillRect(x + 17, y, 6, 6);
    }
    // La Torre 1, con ventanas en cada piso.
    g.fillStyle(0xecd9c6).fillRect(0, 14, 90, 176);
    g.fillStyle(0xd9b79a).fillRect(0, 14, 24, 176);
    g.fillStyle(0x8a7a6c).fillRect(0, 10, 94, 5);
    for (let piso = 0; piso < 7; piso++) {
      for (const x of [30, 62]) g.fillStyle(0x2b2738).fillRect(x - 1, 27 + piso * 23, 20, 16).fillStyle(0x7b739c).fillRect(x + 1, 29 + piso * 23, 16, 12);
    }
    // La ventana abierta del piso 7.
    g.fillStyle(0x17121c).fillRect(60, 24, 30, 36);
    g.fillStyle(0x3a3150).fillRect(63, 27, 27, 30);
    g.fillStyle(0xd9d2e8).fillRect(56, 27, 6, 30);
    this.letras(30, 6, 'TORRE 1', 7, '#2b2738');

    // El parque: camino, árboles, banca y columpio.
    g.fillStyle(0xd8c49a).fillRect(92, 196, 108, 8);
    for (const [x, y] of [[108, 160], [150, 152], [188, 164]]) {
      g.fillStyle(0x6b4a2e).fillRect(x - 3, y, 6, SUELO - y);
      g.fillStyle(0x3f7d3a).fillCircle(x, y - 4, 15).fillCircle(x - 10, y + 3, 10).fillCircle(x + 10, y + 3, 10);
      g.fillStyle(0x58a04c).fillCircle(x - 3, y - 8, 8);
    }
    g.fillStyle(0x7a4a2a).fillRect(122, 182, 22, 4).fillRect(124, 186, 3, 6).fillRect(139, 186, 3, 6);
    g.lineStyle(2, 0xc0392b).lineBetween(162, 190, 170, 168).lineBetween(170, 168, 182, 168).lineBetween(182, 168, 190, 190);
    g.lineStyle(1, 0x2a2d36).lineBetween(174, 168, 174, 182).lineBetween(179, 168, 179, 182);
    this.letras(146, 214, 'PARQUE', 7, '#ffffff');

    // La carretera de dos carriles que atraviesan por encima.
    const via = [[210, 176], [258, 176], [282, 225], [194, 225]].map(([x, y]) => ({ x, y }));
    g.fillStyle(0x3b3943).fillPoints(via, true);
    g.lineStyle(2, 0xe8e8ee).lineBetween(210, 176, 194, 225).lineBetween(258, 176, 282, 225);
    g.fillStyle(0xf2d04a);
    for (const [y, alto] of [[179, 6], [192, 9], [208, 12]]) g.fillRect(235, y, 2, alto);

    // Los restaurantes.
    this.restaurante(g, 270, 130, 76, 0xf4f1ea, 0xd32f2f, 'KFC', 14);
    this.restaurante(g, 350, 146, 50, 0xf2d9a0, 0x2e7d4f, 'PIZZA', 8);
    // El balde de pollo sobre el letrero.
    g.fillStyle(0xf4f1ea).fillTriangle(314, 108, 338, 108, 334, 128).fillTriangle(314, 108, 334, 128, 318, 128);
    g.fillStyle(0xd32f2f).fillRect(319, 108, 4, 20).fillRect(329, 108, 4, 20);
    g.fillStyle(0xc98a3a).fillCircle(319, 107, 5).fillCircle(327, 104, 6).fillCircle(334, 108, 4);

    // El poste donde termina el cable, y el cable.
    g.fillStyle(0x4a4e58).fillRect(FIN.x - 2, FIN.y - 4, 4, SUELO - FIN.y + 4);
    g.lineStyle(1.5, 0x17121c);
    for (let i = 0; i < 24; i++) {
      const a = cable(i / 24);
      const b = cable((i + 1) / 24);
      g.lineBetween(a.x, a.y, b.x, b.y);
    }
  }

  restaurante(g, x, y, ancho, pared, color, nombre, tam) {
    g.fillStyle(0x17121c).fillRect(x - 1, y - 1, ancho + 2, SUELO - y + 2);
    g.fillStyle(pared).fillRect(x, y, ancho, SUELO - y);
    g.fillStyle(color).fillRect(x, y, ancho, 18);
    for (let i = 0; i < ancho; i += 8) g.fillStyle(i % 16 ? 0xffffff : color).fillRect(x + i, y + 18, Math.min(8, ancho - i), 8); // el toldo
    g.fillStyle(0x2c3a4a).fillRect(x + 6, SUELO - 28, ancho / 2 - 6, 20); // vitrina
    g.fillStyle(0x6b3a22).fillRect(x + ancho - 22, SUELO - 30, 16, 30); // puerta
    this.letras(x + ancho / 2, y + 9, nombre, tam, '#ffffff').setDepth(2);
  }

  // Unos zombis dando vueltas allá abajo.
  zombis() {
    if (!this.anims.exists('tirolesa-zombi')) {
      this.anims.create({ key: 'tirolesa-zombi', frames: this.anims.generateFrameNumbers('zombi', { start: 1, end: 4 }), frameRate: 5, repeat: -1 });
    }
    for (const [x, hasta, ms] of [[104, 150, 7000], [196, 160, 6000], [232, 246, 3000]]) {
      const z = this.add.sprite(x, 205, 'zombi').setOrigin(0.5, 1).setScale(0.8).play('tirolesa-zombi');
      z.setFlipX(hasta < x);
      this.tweens.add({ targets: z, x: hasta, duration: ms, yoyo: true, repeat: -1, onYoyo: () => z.toggleFlipX(), onRepeat: () => z.toggleFlipX() });
    }
  }

  // Sale por la ventana, baja por el cable, se suelta y entra al KFC.
  viajar(nombre, espera) {
    const clave = 'tirolesa-' + nombre;
    if (!this.anims.exists(clave)) {
      this.anims.create({ key: clave, frames: this.anims.generateFrameNumbers(nombre, { start: 0, end: 3 }), frameRate: 8, repeat: -1 });
    }
    // El dibujo mira a la izquierda: se voltea para mirar hacia el KFC.
    const s = this.add.sprite(76, 56, nombre, 0).setOrigin(0.5, 30 / 32).setScale(1.3).setFlipX(true).setDepth(10).setAlpha(0);
    const polea = this.add.graphics().setDepth(11).setVisible(false);
    polea.fillStyle(0x17121c).fillCircle(0, 0, 3).fillRect(-9, 7, 18, 3);
    polea.lineStyle(1.5, 0x17121c).lineBetween(0, 0, -7, 7).lineBetween(0, 0, 7, 7);
    polea.lineBetween(-8, 9, -3, 26).lineBetween(8, 9, 3, 26); // las correas

    this.tweens.add({ targets: s, alpha: 1, delay: espera - 900, duration: 400 });
    this.time.delayedCall(espera, () => {
      sonar('salto');
      // Se cuelgan de la polea: los pies quedan abajo del cable.
      const alto = 38 * ESCALA; // la cabeza queda debajo de la polea
      this.tweens.add({
        targets: s,
        x: INICIO.x + 6,
        y: INICIO.y + alto,
        scale: ESCALA,
        duration: 500,
        onComplete: () => {
          polea.setVisible(true);
          s.setFrame(1);
          sonar('tirolesa');
          this.tweens.addCounter({
            from: 0.03,
            to: 1,
            duration: 5200,
            ease: 'Sine.easeInOut',
            onUpdate: (t) => {
              const p = cable(t.getValue());
              polea.setPosition(p.x, p.y);
              s.setPosition(p.x, p.y + alto).setAngle(Math.sin(t.getValue() * 18) * 5);
            },
            onComplete: () => this.aterrizar(s, polea, clave, nombre),
          });
        },
      });
    });
    return s;
  }

  aterrizar(s, polea, clave, nombre) {
    polea.setVisible(false);
    s.setAngle(0);
    this.tweens.add({
      targets: s,
      y: SUELO + 4,
      x: FIN.x + 10,
      duration: 350,
      ease: 'Quad.easeIn',
      onComplete: () => {
        sonar('paso');
        s.play(clave);
        const puerta = 332;
        this.tweens.add({
          targets: s,
          x: puerta,
          duration: 1100,
          onComplete: () => {
            s.stop().setFrame(0);
            if (nombre === 'mariana') sonar('puerta');
            this.tweens.add({ targets: s, alpha: 0, duration: 300 });
          },
        });
      },
    });
  }

  ganar() {
    sonar('victoria');
    this.add.rectangle(0, 0, ANCHO, ALTO, 0x000000, 0.7).setOrigin(0).setDepth(700);
    this.letras(ANCHO / 2, ALTO / 2, '¡Nivel 5 superado!\nLlegaron a KFC', 12, '#ffd54a').setDepth(701);
  }
}
