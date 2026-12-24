// Llegan donde Soto: se bajan del MIO por la puerta de adelante y caminan hasta él.
import Phaser from 'phaser';
import { sonar } from './sonidos.js';
import { crearMoto } from './viaje-mio.js';

const ANCHO = 400;
const ALTO = 225;
const PISO = 212; // el andén donde caminan
const PUERTA_X = 318; // la puerta abierta en el dibujo del bus
const ESCALA = 2.8; // Mariana y Camilo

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

    this.add.image(52, PISO + 2, crearMoto(this)).setOrigin(0.5, 1).setScale(2.6);
    this.soto = this.add.sprite(108, PISO + 2, 'soto', 0).setOrigin(0.5, 1).setScale(1.75);

    for (const n of ['mariana', 'camilo']) {
      if (!this.anims.exists('llegada-' + n)) {
        this.anims.create({ key: 'llegada-' + n, frames: this.anims.generateFrameNumbers(n, { start: 0, end: 3 }), frameRate: 9, repeat: -1 });
      }
    }
    // Se bajan uno detrás del otro: primero Mariana.
    this.time.delayedCall(900, () => sonar('puerta'));
    this.bajar('mariana', 1500, 160);
    this.bajar('camilo', 2900, 208, () => this.saludar());
  }

  // Aparece en la puerta, baja los dos escalones y camina hasta donde le toca.
  bajar(nombre, espera, hasta, despues) {
    const s = this.add.sprite(PUERTA_X, 166, nombre, 0).setOrigin(0.5, 30 / 32).setScale(ESCALA).setAlpha(0);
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

  saludar() {
    this.soto.setFrame(6); // pulgar arriba
    this.tweens.add({ targets: this.soto, y: this.soto.y - 6, duration: 180, yoyo: true, repeat: 1 });
    sonar('victoria');
    this.time.delayedCall(1200, () => {
      this.add.text(ANCHO / 2, 20, 'Continuará...', { fontFamily: 'monospace', fontSize: '12px', color: '#ffd54a', resolution: 3 })
        .setOrigin(0.5).setBackgroundColor('#000000bb').setPadding(5, 2, 5, 2);
    });
  }
}
