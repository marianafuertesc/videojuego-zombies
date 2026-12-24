// La mansión de Soto: entran detrás de él, suben las escaleras y se sientan en la sala.
import Phaser from 'phaser';
import { sonar } from './sonidos.js';
import { sotoLleno } from './selfie-soto.js';
import { fondoFachada, fondoVestibulo, fondoSala } from './mansion-arte.js';

const ANCHO = 400;
const PERSONAJES = ['soto', 'mariana', 'camilo']; // en el orden en que caminan

export default class EscenaMansion extends Phaser.Scene {
  constructor() {
    super('Mansion');
  }

  preload() {
    for (const n of ['mariana', 'camilo']) {
      this.load.spritesheet(n, `assets/personajes/${n}_caminar.png`, { frameWidth: 32, frameHeight: 32 });
    }
    this.load.spritesheet('soto', 'assets/personajes/soto.png', { frameWidth: 24, frameHeight: 47 });
  }

  create() {
    this.fuente = null;
    this.cameras.main.setOrigin(0, 0).setZoom(3);
    const hoja = sotoLleno(this);
    for (const n of PERSONAJES) {
      if (!this.anims.exists('mansion-' + n)) {
        const [textura, start, end] = n === 'soto' ? [hoja, 1, 4] : [n, 0, 3];
        this.anims.create({ key: 'mansion-' + n, frames: this.anims.generateFrameNumbers(textura, { start, end }), frameRate: 9, repeat: -1 });
      }
    }
    this.afuera();
  }

  // Cambia de fondo y vuelve a poner a los tres.
  escenario(fondo) {
    this.tweens.killAll();
    if (this.fuente) this.fuente.remove();
    this.fuente = null;
    this.children.removeAll(true);
    this.add.image(0, 0, fondo).setOrigin(0).setDepth(-1000);
    this.gente = {};
    for (const n of PERSONAJES) {
      const s = this.add.sprite(-40, 0, n === 'soto' ? sotoLleno(this) : n, 0);
      s.setOrigin(0.5, n === 'soto' ? 1 : 30 / 32).setVisible(false);
      this.gente[n] = s;
    }
    this.cameras.main.fadeIn(700, 0, 0, 0);
  }

  letrero(y, texto, tam) {
    return this.add.text(ANCHO / 2, y, texto, { fontFamily: 'monospace', fontSize: `${tam}px`, color: '#ffd54a', resolution: 3 })
      .setOrigin(0.5).setBackgroundColor('#000000bb').setPadding(5, 2, 5, 2).setDepth(1000);
  }

  // Soto mira a la derecha en su dibujo; ustedes, a la izquierda.
  mirar(nombre, haciaDerecha) {
    this.gente[nombre].setFlipX(nombre === 'soto' ? !haciaDerecha : haciaDerecha);
  }

  // Camina por una lista de puntos [x, y, escala, segundos].
  recorrer(nombre, puntos, espera, despues) {
    const s = this.gente[nombre];
    const factor = nombre === 'soto' ? 0.72 : 1.11; // así los tres miden lo mismo
    const [x0, y0, e0] = puntos[0];
    s.setPosition(x0, y0).setScale(e0 * factor);
    const paso = (i) => {
      if (i >= puntos.length) {
        s.stop().setFrame(0);
        if (despues) despues();
        return;
      }
      const [x, y, escala, seg] = puntos[i];
      this.mirar(nombre, x > s.x);
      this.tweens.add({
        targets: s, x, y, scale: escala * factor, duration: seg * 1000,
        onUpdate: () => {
          s.setDepth(s.y); // el que está más abajo tapa al de atrás
          sonar('paso', 260);
        },
        onComplete: () => paso(i + 1),
      });
    };
    this.time.delayedCall(espera, () => {
      s.setVisible(true).setDepth(y0).play('mansion-' + nombre);
      paso(1);
    });
  }

  irA(siguiente, espera = 500) {
    this.time.delayedCall(espera, () => {
      this.cameras.main.fadeOut(600, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', siguiente);
    });
  }

  // 1) Caminan detrás de Soto hasta la puerta.
  afuera() {
    this.escenario(fondoFachada(this));
    const camino = [[-20, 210, 2, 0], [200, 208, 1.8, 3.2], [250, 196, 1.5, 0.9], [250, 181, 1.2, 0.7]];
    PERSONAJES.forEach((n, i) => {
      this.recorrer(n, camino, 500 + i * 800, () => {
        this.tweens.add({ targets: this.gente[n], alpha: 0, duration: 250 }); // entra
        if (n === 'camilo') this.irA(() => this.vestibulo(), 600);
      });
    });
    this.time.delayedCall(4200, () => sonar('puerta'));
  }

  // 2) El vestíbulo: rodean la piscina y suben la escalera de la izquierda.
  vestibulo() {
    this.escenario(fondoVestibulo(this));
    const camino = [[240, 250, 2.2, 0], [190, 212, 1.8, 1.4], [128, 196, 1.7, 1.2], [44, 96, 1.4, 3], [20, 88, 1.4, 0.7]];
    PERSONAJES.forEach((n, i) => {
      this.recorrer(n, camino, 900 + i * 900, () => {
        this.gente[n].setVisible(false);
        if (n === 'camilo') this.irA(() => this.sala());
      });
    });
    this.agua();
  }

  // Chorritos de la fuente.
  agua() {
    this.fuente = this.time.addEvent({
      delay: 70,
      loop: true,
      callback: () => {
        const lado = Phaser.Math.Between(-18, 18);
        const gota = this.add.rectangle(200, 128, 2, 2, 0xbfefff).setDepth(172);
        this.tweens.add({ targets: gota, x: 200 + lado, duration: 700 });
        this.tweens.add({ targets: gota, y: 118, duration: 250, ease: 'Sine.easeOut' });
        this.tweens.add({ targets: gota, y: 170, delay: 250, duration: 450, ease: 'Sine.easeIn', onComplete: () => gota.destroy() });
      },
    });
  }

  // 3) La sala: ustedes al sofá y Soto a su sillón.
  sala() {
    this.escenario(fondoSala(this));
    const sitios = { soto: 286, mariana: 128, camilo: 172 };
    PERSONAJES.forEach((n, i) => {
      const x = sitios[n];
      this.recorrer(n, [[-25, 214, 2.2, 0], [x, 214, 2.2, (x + 25) / 110]], 700 + i * 500, () => {
        this.sentar(n);
        if (n === 'soto') {
          this.time.delayedCall(900, () => {
            sonar('victoria');
            this.letrero(16, 'Continuará...', 12);
          });
        }
      });
    });
  }

  // Sentado: se ve de la cintura para arriba, apoyado en el asiento.
  sentar(nombre) {
    const s = this.gente[nombre];
    sonar('recoger');
    if (nombre === 'soto') {
      this.mirar(nombre, false);
      s.setCrop(0, 0, 24, 34);
      this.tweens.add({ targets: s, y: 180 + 13 * s.scaleY, duration: 350 });
    } else {
      this.mirar(nombre, true);
      s.setCrop(0, 0, 32, 24);
      this.tweens.add({ targets: s, y: 180 + 6 * s.scaleY, duration: 350 });
    }
  }
}
