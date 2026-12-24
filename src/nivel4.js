// Nivel 4: el pasillo de la Torre 1 y el ascensor hasta el piso 7.
// Caminan con A / D (Mariana) y las flechas (Camilo). Al llegar los dos al ascensor se suben,
// hablan, y se besan mientras el ascensor va subiendo.
import Phaser from 'phaser';
import { MARIANA, controles } from './modo.js';
import { sonar, musicaAscensor } from './sonidos.js';
import { globoSobre } from './globo-pixel.js';

const ANCHO = 400;
const GLOBO = 0.95; // tamaño de los globos de texto (más grandes que en los otros niveles)
const ALTO = 225;
const ZOOM = 3;
const LARGO = ANCHO; // el pasillo es cortico: cabe en una pantalla
const PISO = 200; // donde pisan
const PUERTA_X = 318; // centro del ascensor en el pasillo
const ESCALA = 3.2; // tamaño de ustedes en el pasillo
const PISO_FINAL = 7;
const PISOS = 12; // los que tiene la torre (nosotros nos bajamos en el 7)
const DEMO = new URLSearchParams(window.location.search).has('demo');

const FRASES = [
  ['mariana', '¡Wow! Qué divertido fue atropellar un montón de zombis.'],
  ['camilo', 'Sí, tu talento.'],
];

export default class EscenaNivel4 extends Phaser.Scene {
  constructor() {
    super('Nivel4');
  }

  preload() {
    for (const n of ['mariana', 'camilo']) {
      this.load.spritesheet(n, `assets/personajes/${n}_caminar.png`, { frameWidth: 32, frameHeight: 32 });
    }
    this.load.spritesheet('beso', 'assets/personajes/beso.png', { frameWidth: 46, frameHeight: 59 });
  }

  create() {
    this.cameras.main.setOrigin(0, 0).setZoom(ZOOM).fadeIn(600, 0, 0, 0);
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.teclas = this.input.keyboard.addKeys({ A: K.A, D: K.D, LEFT: K.LEFT, RIGHT: K.RIGHT });
    this.fase = 'pasillo';
    this.pasos = 0;
    this.pasillo();
    this.quien = {};
    for (const [nombre, x] of [['mariana', 104], ['camilo', 40]]) {
      const clave = 'n4-camina-' + nombre;
      if (!this.anims.exists(clave)) {
        this.anims.create({ key: clave, frames: this.anims.generateFrameNumbers(nombre, { start: 0, end: 3 }), frameRate: 8, repeat: -1 });
      }
      // El dibujo mira a la izquierda: se voltea para mirar a la derecha.
      this.quien[nombre] = this.add.sprite(x, PISO, nombre, 0).setOrigin(0.5, 30 / 32).setScale(ESCALA).setDepth(20).setFlipX(true);
    }
    this.ayuda = this.letras(ANCHO / 2, 214, controles('Vayan al ascensor:  Mariana A / D  ·  Camilo ← →'), 8, '#3a3a44').setScrollFactor(0).setDepth(50);
  }

  letras(x, y, texto, tam, color) {
    return this.add.text(x, y, texto, { fontFamily: 'monospace', fontSize: `${tam}px`, color, resolution: ZOOM, align: 'center' }).setOrigin(0.5);
  }

  // --- El pasillo de paredes blancas ------------------------------------------------------
  pasillo() {
    const g = this.add.graphics();
    g.fillStyle(0xd9d9de).fillRect(0, 0, LARGO, 22); // techo
    g.fillStyle(0xf4f3ef).fillRect(0, 22, LARGO, 158); // pared blanca
    g.fillStyle(0xc4c2bc).fillRect(0, 172, LARGO, 8); // guardaescoba
    g.fillStyle(0xb9b4aa).fillRect(0, 180, LARGO, 45); // piso
    g.lineStyle(1, 0xa29d93);
    for (let x = 0; x < LARGO + 40; x += 40) g.lineBetween(x + 20, 180, x, 225);
    g.lineBetween(0, 204, LARGO, 204);
    for (const x of [50, 190]) {
      g.fillStyle(0xfff6c8).fillRect(x, 16, 48, 6); // lámparas
      g.fillStyle(0xfff6c8, 0.18).fillTriangle(x + 4, 22, x + 44, 22, x + 24, 90);
    }
    // El ascensor, al final.
    g.fillStyle(0x6b6f78).fillRect(PUERTA_X - 58, 52, 116, 128);
    g.fillStyle(0x23252c).fillRect(PUERTA_X - 52, 60, 104, 120);
    g.fillStyle(0xd7dbe2).fillRect(PUERTA_X - 50, 62, 100, 118); // adentro, se ve al abrir
    g.fillStyle(0x23252c).fillRect(PUERTA_X - 18, 32, 36, 16);
    this.letras(PUERTA_X, 40, '▲ 1', 9, '#ff6a4a');
    this.letras(PUERTA_X, 22, 'ASCENSOR', 9, '#3a3a44').setDepth(1);
    g.fillStyle(0x8d8a84).fillRect(PUERTA_X - 74, 118, 8, 16);
    this.boton = this.add.circle(PUERTA_X - 70, 124, 2.5, 0x555a66);
    this.puertas = [-1, 1].map((lado) =>
      this.add.rectangle(PUERTA_X + lado * 50, 62, 50, 118, 0x9aa0ab).setOrigin(lado < 0 ? 0 : 1, 0).setStrokeStyle(1, 0x6b6f78).setDepth(10)
    );
  }

  subirse() {
    this.fase = 'subiendo';
    this.ayuda.destroy();
    for (const p of Object.values(this.quien)) p.stop().setFrame(0);
    this.boton.setFillStyle(0xffd54a);
    sonar('bip');
    this.time.delayedCall(500, () => {
      sonar('puerta');
      this.tweens.add({ targets: this.puertas, scaleX: 0.08, duration: 600 });
    });
    this.time.delayedCall(1200, () => {
      for (const [nombre, dx] of [['mariana', -22], ['camilo', 22]]) {
        const p = this.quien[nombre];
        const x = PUERTA_X + dx;
        p.setFlipX(x > p.x).play('n4-camina-' + nombre);
        this.tweens.add({ targets: p, x, y: PISO - 16, scale: ESCALA * 0.9, duration: 900, onComplete: () => p.stop().setFrame(0) });
      }
    });
    this.time.delayedCall(2400, () => {
      sonar('puerta');
      for (const p of Object.values(this.quien)) p.setDepth(5); // quedan detrás de las puertas
      this.tweens.add({ targets: this.puertas, scaleX: 1, duration: 600 });
    });
    this.time.delayedCall(3300, () => {
      const c = this.cameras.main;
      c.fadeOut(500, 0, 0, 0);
      c.once('camerafadeoutcomplete', () => {
        this.ascensor();
        c.fadeIn(500, 0, 0, 0);
      });
    });
  }

  // --- Adentro del ascensor ---------------------------------------------------------------
  ascensor() {
    this.children.removeAll(true);
    this.cameras.main.scrollX = 0;
    const g = this.add.graphics();
    g.fillStyle(0x8d939e).fillRect(0, 0, ANCHO, ALTO);
    g.fillStyle(0xaab0bb).fillRect(50, 24, 300, 176);
    for (let x = 50; x <= 350; x += 75) g.fillStyle(0x9299a5).fillRect(x, 24, 3, 176);
    g.fillStyle(0xd9dde4).fillRect(50, 138, 300, 4); // la baranda
    g.fillStyle(0x5d626d).fillRect(0, 200, ANCHO, 25);
    g.fillStyle(0xfff6c8).fillRect(120, 24, 160, 5);
    // El tablero de botones.
    g.fillStyle(0x3a3e48).fillRect(352, 80, 44, 94);
    this.botonesPiso = [];
    for (let n = 1; n <= PISOS; n++) {
      // Dos columnas, de abajo hacia arriba.
      const x = n % 2 ? 364 : 384;
      const y = 164 - Math.floor((n - 1) / 2) * 15;
      this.botonesPiso[n] = this.add.circle(x, y, 6.5, 0x6b6f78);
      this.letras(x, y, `${n}`, 7, '#ffffff');
    }
    this.botonesPiso[PISO_FINAL].setFillStyle(0xd9972b);
    // La pantalla que va mostrando el piso.
    this.add.rectangle(ANCHO / 2, 13, 68, 20, 0x17121c).setDepth(40); // los corazones pasan por detrás
    this.pantalla = this.letras(ANCHO / 2, 13, '▲ 1', 14, '#ff6a4a').setDepth(41);
    // Rayitas de luz que bajan por las paredes: así se nota que está subiendo.
    this.luces = [18, 382, 34].map((x, i) => this.add.rectangle(x, i * 70, 4, 26, 0xfff6c8, 0.8));
    this.marcarPiso(1);

    this.quien = {
      mariana: this.add.sprite(150, 214, 'mariana', 0).setOrigin(0.5, 30 / 32).setScale(5).setFlipX(true),
      camilo: this.add.sprite(250, 214, 'camilo', 0).setOrigin(0.5, 30 / 32).setScale(5),
    };
    this.fase = 'ascensor';
    const apagarMusica = musicaAscensor();
    this.events.once('shutdown', apagarMusica);
    this.conversar(FRASES, () => this.besarse());
  }

  marcarPiso(n) {
    this.piso = n;
    this.pantalla.setText(n === PISO_FINAL ? `${n}` : `▲ ${n}`);
    this.botonesPiso[n].setFillStyle(0xffd54a);
  }

  conversar(frases, despues) {
    frases.forEach(([nombre, texto], i) => {
      this.time.delayedCall(700 + i * 2900, () => {
        if (this.globo) this.globo.destroy();
        sonar('voz');
        this.globo = globoSobre(this, texto, this.quien[nombre].x, GLOBO, ANCHO).setY(66).setScale(0).setDepth(620);
        this.tweens.add({ targets: this.globo, scale: GLOBO, duration: 220, ease: 'Back.easeOut' });
      });
    });
    this.time.delayedCall(700 + frases.length * 2900, () => {
      this.globo.destroy();
      this.globo = null;
      despues();
    });
  }

  // Se besan mucho mientras el ascensor sube del 1 al 7.
  besarse() {
    for (const p of Object.values(this.quien)) p.setVisible(false);
    const k = this.add.sprite(ANCHO / 2, 216, 'beso', 0).setOrigin(0.5, 1).setScale(3.4).setDepth(30);
    sonar('beso');
    const orden = [0, 1, 2, 3];
    let n = 0;
    this.time.addEvent({
      delay: 260,
      loop: true,
      callback: () => {
        n++;
        // Primero se abrazan y después se quedan besándose.
        k.setFrame(n < 4 ? orden[n] : 2 + (n % 2));
        if (n % 9 === 0) sonar('beso');
      },
    });
    const corazones = this.time.addEvent({ delay: 160, loop: true, callback: () => this.corazon() });
    const subir = this.time.addEvent({
      delay: 1500,
      repeat: PISO_FINAL - 2,
      callback: () => {
        this.marcarPiso(this.piso + 1);
        sonar('bip');
        if (this.piso < PISO_FINAL) return;
        subir.remove();
        this.time.delayedCall(1400, () => {
          corazones.remove();
          this.fase = 'llegaron';
          this.ganar(); // ya no dicen nada más: se quedan en el beso
        });
      },
    });
  }

  corazon() {
    const x = ANCHO / 2 + Phaser.Math.Between(-60, 60);
    const y = Phaser.Math.Between(70, 150);
    const color = Phaser.Math.RND.pick([0xff4d6d, 0xff85a1, 0xe0245e]);
    const t = Phaser.Math.FloatBetween(1.5, 3);
    const c = this.add.graphics({ x, y }).setDepth(31);
    c.fillStyle(color).fillCircle(-t, 0, t * 1.2).fillCircle(t, 0, t * 1.2).fillTriangle(-t * 2.1, t * 0.4, t * 2.1, t * 0.4, 0, t * 3);
    this.tweens.add({ targets: c, y: y - 50, alpha: 0, duration: 1500, onComplete: () => c.destroy() });
  }

  ganar() {
    sonar('victoria');
    this.add.rectangle(0, 0, ANCHO, ALTO, 0x000000, 0.75).setOrigin(0).setDepth(700);
    this.letras(ANCHO / 2, ALTO / 2, '¡Nivel 4 superado!\nLlegaron al piso 7', 12, '#ffd54a').setDepth(701);
    this.time.delayedCall(4000, () => this.scene.start('Nivel5')); // la abuela
  }

  // --- Cada instante ----------------------------------------------------------------------
  update(tiempo, delta) {
    const dt = Math.min(delta, 50) / 1000;
    if (this.fase === 'ascensor') {
      for (const l of this.luces) l.y = (l.y + (this.piso > 1 ? 220 : 90) * dt) % (ALTO + 30);
      return;
    }
    if (this.fase !== 'pasillo') return;
    const t = this.teclas;
    const mandos = { mariana: [t.A, t.D], camilo: [t.LEFT, t.RIGHT] };
    let caminando = false;
    for (const [nombre, p] of Object.entries(this.quien)) {
      const [izq, der] = mandos[nombre];
      let dir = (der.isDown ? 1 : 0) - (izq.isDown ? 1 : 0);
      if (MARIANA && nombre === 'camilo') dir = p.x < this.quien.mariana.x - 30 ? 1 : 0;
      if (DEMO) dir = p.x < PUERTA_X - (nombre === 'mariana' ? 30 : 90) ? 1 : 0;
      if (dir) {
        p.x = Phaser.Math.Clamp(p.x + dir * 85 * dt, 30, PUERTA_X + 30);
        p.setFlipX(dir > 0).play('n4-camina-' + nombre, true);
        caminando = true;
      } else p.stop().setFrame(0);
    }
    if (caminando && tiempo > this.pasos) {
      this.pasos = tiempo + 270;
      sonar('paso');
    }
    const { mariana, camilo } = this.quien;
    const medio = (mariana.x + camilo.x) / 2;
    this.cameras.main.scrollX = Phaser.Math.Clamp(medio - ANCHO / 2, 0, LARGO - ANCHO);
    if (Math.min(mariana.x, camilo.x) > PUERTA_X - 110) this.subirse();
  }
}
