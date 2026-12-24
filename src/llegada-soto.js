// Llegan donde Soto: se bajan del MIO por la puerta de adelante y caminan hasta él.
import Phaser from 'phaser';
import { sonar } from './sonidos.js';
import { crearMoto } from './viaje-mio.js';
import { sotoLleno } from './selfie-soto.js';
import { globoPixel, ESCALA_GLOBO } from './globo-pixel.js';

const ANCHO = 400;
const ALTO = 225;
const PISO = 212; // el andén donde caminan
const PUERTA_X = 318; // la puerta abierta en el dibujo del bus
const ESCALA = 3.55; // Mariana y Camilo, de la misma altura que Soto
const DEMO = new URLSearchParams(window.location.search).has('demo');

// Lo que se dicen al encontrarse: quién, qué y a qué altura sale el globo.
const CHARLA = [
  { quien: 'Soto', texto: '¡Holaaaaaaaaaaa!', x: 108, y: PISO - 106 },
  { quien: 'Camilo y Mariana', texto: '¡Hola, Soto!', x: 212, y: PISO - 106 },
  { quien: 'Soto', texto: '¡O sí o sí!', x: 108, y: PISO - 106 },
  { quien: 'Soto', texto: '¡Vengan rápido, que es peligroso!', x: 108, y: PISO - 106 },
];

export default class EscenaLlegada extends Phaser.Scene {
  constructor() {
    super('Llegada');
  }

  preload() {
    this.load.image('mio-llegada', 'assets/niveles/mio/llegada.webp');
    for (const n of ['mariana', 'camilo']) {
      this.load.spritesheet(n, `assets/personajes/${n}_caminar.png`, { frameWidth: 32, frameHeight: 32 });
    }
    this.load.spritesheet('soto', 'assets/personajes/soto.png', { frameWidth: 24, frameHeight: 47 });
  }

  create() {
    this.cameras.main.setOrigin(0, 0).setZoom(3).fadeIn(900, 0, 0, 0);
    this.textures.get('mio-llegada').setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.add.image(0, 0, 'mio-llegada').setOrigin(0).setDisplaySize(ANCHO, ALTO);

    this.add.image(44, PISO + 2, crearMoto(this)).setOrigin(0.5, 1).setScale(2.6);
    this.soto = this.add.sprite(108, PISO + 2, sotoLleno(this), 0).setOrigin(0.5, 1).setScale(2.3);

    for (const n of ['mariana', 'camilo']) {
      if (!this.anims.exists('llegada-' + n)) {
        this.anims.create({ key: 'llegada-' + n, frames: this.anims.generateFrameNumbers(n, { start: 0, end: 3 }), frameRate: 9, repeat: -1 });
      }
    }
    // Se bajan uno detrás del otro: primero Mariana.
    this.esperando = null;
    // Con Enter se pasa a la siguiente frase.
    this.input.keyboard.on('keydown-ENTER', (e) => {
      if (!e.repeat && this.esperando && this.time.now > this.esperando.desde) this.seguir();
    });
    this.time.delayedCall(900, () => sonar('puerta'));
    this.bajar('mariana', 1500, 182);
    this.bajar('camilo', 2900, 240, () => this.charlar(0));
  }

  // Aparece en la puerta, baja los dos escalones y camina hasta donde le toca.
  bajar(nombre, espera, hasta, despues) {
    const s = this.add.sprite(PUERTA_X, 166, nombre, 0).setOrigin(0.5, 30 / 32).setScale(ESCALA).setAlpha(0);
    this[nombre] = s;
    const paso = (x, y, ms, sigue) => this.tweens.add({ targets: s, x, y, duration: ms, onComplete: sigue });
    this.time.delayedCall(espera, () => {
      this.tweens.add({ targets: s, alpha: 1, duration: 350 });
      s.play('llegada-' + nombre);
      sonar('escalon');
      paso(PUERTA_X, 186, 500, () => {
        sonar('escalon');
        paso(PUERTA_X - 10, PISO, 400, () => {
          this.tweens.add({
            targets: s,
            x: hasta,
            duration: (PUERTA_X - 10 - hasta) * 18,
            onUpdate: () => sonar('paso', 270),
            onComplete: () => {
              s.stop().setFrame(0);
              if (despues) despues();
            },
          });
        });
      });
    });
  }

  charlar(i) {
    if (i >= CHARLA.length) {
      this.entrar();
      return;
    }
    const { quien, texto, x, y } = CHARLA[i];
    if (i === 0) {
      this.soto.setFrame(6); // pulgar arriba
      this.tweens.add({ targets: this.soto, y: this.soto.y - 6, duration: 180, yoyo: true, repeat: 1 });
    }
    sonar('voz');
    const globo = globoPixel(this, texto).setPosition(x, y).setScale(0).setDepth(20);
    this.tweens.add({ targets: globo, scale: ESCALA_GLOBO, duration: 200, ease: 'Back.easeOut' });
    const pista = this.letrero(ALTO - 10, `${quien}: pulsa Enter ↵`, 7);
    this.esperando = {
      desde: this.time.now + 300,
      seguir: () => {
        globo.destroy();
        pista.destroy();
        this.charlar(i + 1);
      },
    };
    if (DEMO) this.time.delayedCall(2500, () => this.seguir());
  }

  seguir() {
    const e = this.esperando;
    this.esperando = null;
    if (e) e.seguir();
  }

  letrero(y, texto, tam) {
    return this.add.text(ANCHO / 2, y, texto, { fontFamily: 'monospace', fontSize: `${tam}px`, color: '#ffd54a', resolution: 3 })
      .setOrigin(0.5).setBackgroundColor('#000000bb').setPadding(5, 2, 5, 2).setDepth(30);
  }

  // Se van detrás de Soto hacia la casa.
  entrar() {
    this.anims.exists('llegada-soto') || this.anims.create({ key: 'llegada-soto', frames: this.anims.generateFrameNumbers('soto-lleno', { start: 1, end: 4 }), frameRate: 9, repeat: -1 });
    this.soto.setFlipX(true).play('llegada-soto');
    this.mariana.play('llegada-mariana');
    this.camilo.play('llegada-camilo');
    for (const s of [this.soto, this.mariana, this.camilo]) {
      this.tweens.add({ targets: s, x: s.x - 260, duration: 2600, onUpdate: () => sonar('paso', 200) });
    }
    this.time.delayedCall(2200, () => {
      this.cameras.main.fadeOut(600, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Mansion'));
    });
  }
}
