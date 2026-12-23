// Adentro del KFC: van a las pantallas de autoservicio, piden "lo de siempre" y se sientan.
import Phaser from 'phaser';
import { sonar } from './sonidos.js';
import { globoPixel } from './globo-pixel.js';

const ANCHO = 400;
const ALTO = 225;
const ZOOM = 3;
const PISO = 218;
const ESCALA = 3.5; // tamaño de ustedes
const GLOBO = 0.95;
const MESA_X = 112; // centro de la mesa

export default class EscenaKFC extends Phaser.Scene {
  constructor() {
    super('KFC');
  }

  preload() {
    for (const n of ['mariana', 'camilo']) {
      this.load.spritesheet(n, `assets/personajes/${n}_caminar.png`, { frameWidth: 32, frameHeight: 32 });
    }
    this.load.image('kfc-adentro', 'assets/niveles/kfc.webp');
  }

  create() {
    this.cameras.main.setOrigin(0, 0).setZoom(ZOOM).fadeIn(700, 0, 0, 0);
    this.textures.get('kfc-adentro').setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.add.image(0, 0, 'kfc-adentro').setOrigin(0).setDisplaySize(ANCHO, ALTO);
    this.quien = {};
    for (const [nombre, x, depth] of [['mariana', 52, 21], ['camilo', 14, 20]]) {
      const clave = 'kfc-camina-' + nombre;
      if (!this.anims.exists(clave)) {
        this.anims.create({ key: clave, frames: this.anims.generateFrameNumbers(nombre, { start: 0, end: 3 }), frameRate: 9, repeat: -1 });
      }
      this.quien[nombre] = this.add.sprite(x, PISO, nombre, 0).setOrigin(0.5, 30 / 32).setScale(ESCALA).setDepth(depth).setFlipX(true);
    }
    this.sillas();

    // La escena, paso a paso: [a los cuántos ms, qué pasa]
    const pasos = [
      [500, () => this.caminar('camilo', 318, 2600)],
      [500, () => this.caminar('mariana', 262, 2200)],
      [3600, () => {
        this.quien.camilo.setFlipX(false); // mira a Mariana
        this.decir('camilo', '¿Lo de siempre?');
      }],
      [6000, () => this.decir('mariana', 'Obvio, amore.')],
      [8400, () => this.decir('camilo', 'Mi mamita invita.')],
      [10800, () => this.pedir()],
      [14000, () => this.caminar('mariana', MESA_X - 46, 2000)],
      [14000, () => this.caminar('camilo', MESA_X + 46, 2400)],
      [16700, () => this.sentarse()],
      [17800, () => this.servir()],
      [21600, () => this.letras(ANCHO - 48, ALTO - 9, 'Continuará...', 9, '#ffffff').setDepth(60).setBackgroundColor('#000000aa').setPadding(4, 1, 4, 1)],
    ];
    for (const [ms, hacer] of pasos) this.time.delayedCall(ms, hacer);
  }

  letras(x, y, texto, tam, color) {
    return this.add.text(x, y, texto, { fontFamily: 'monospace', fontSize: `${tam}px`, color, resolution: ZOOM, align: 'center' }).setOrigin(0.5);
  }

  caminar(nombre, x, ms) {
    const s = this.quien[nombre];
    s.setFlipX(x > s.x).play('kfc-camina-' + nombre); // el dibujo mira a la izquierda
    this.tweens.add({
      targets: s,
      x,
      duration: ms,
      onUpdate: () => this.sonarPaso(),
      onComplete: () => s.stop().setFrame(0),
    });
  }

  sonarPaso() {
    if (this.time.now < (this.proximoPaso || 0)) return;
    this.proximoPaso = this.time.now + 280;
    sonar('paso');
  }

  decir(nombre, texto) {
    if (this.globo) this.globo.destroy();
    sonar('voz');
    this.globo = globoPixel(this, texto);
    const x = Phaser.Math.Clamp(this.quien[nombre].x, 10, ANCHO - this.globo.width * GLOBO - 4);
    this.globo.setPosition(x, PISO - 104).setScale(0).setDepth(50);
    this.tweens.add({ targets: this.globo, scale: GLOBO, duration: 220, ease: 'Back.easeOut' });
    const globo = this.globo;
    this.time.delayedCall(2100, () => globo.active && globo.setScale(0));
  }

  // Tocan la pantalla grande y sale el pedido.
  pedir() {
    this.quien.camilo.setFlipX(true);
    const pantalla = this.add.rectangle(312, 130, 24, 46, 0xffffff, 0).setDepth(10);
    for (let i = 0; i < 4; i++) {
      this.time.delayedCall(i * 380, () => {
        sonar('bip');
        pantalla.setFillStyle(0xfff3b0, 0.6);
        this.time.delayedCall(140, () => pantalla.setFillStyle(0xfff3b0, 0));
      });
    }
    this.time.delayedCall(1700, () => {
      sonar('recoger');
      const listo = this.letras(312, 88, '¡Pedido listo!', 10, '#ffd54a').setDepth(50).setBackgroundColor('#000000cc').setPadding(4, 2, 4, 2);
      this.time.delayedCall(1400, () => listo.destroy());
    });
  }

  // Las dos sillas, ya puestas junto a la mesa.
  sillas() {
    const g = this.add.graphics().setDepth(15);
    for (const lado of [-1, 1]) {
      const x = MESA_X + lado * 52;
      g.fillStyle(0x17121c).fillRect(x + lado * 8 - 4, 150, 8, 62).fillRect(x - 17, 191, 34, 8);
      g.fillStyle(0xb3202a).fillRect(x + lado * 8 - 3, 151, 6, 40).fillRect(x - 16, 192, 32, 6);
      g.fillStyle(0x3a3040).fillRect(x - 14, 199, 4, 20).fillRect(x + 10, 199, 4, 20);
    }
    const m = this.add.graphics().setDepth(30);
    m.fillStyle(0x17121c).fillRect(MESA_X - 30, 176, 60, 8).fillRect(MESA_X - 4, 184, 8, 32).fillRect(MESA_X - 18, 215, 36, 5);
    m.fillStyle(0xf1e7da).fillRect(MESA_X - 29, 177, 58, 5);
    m.fillStyle(0x8a8494).fillRect(MESA_X - 3, 184, 6, 31).fillRect(MESA_X - 17, 216, 34, 3);
  }

  // Se sientan: se ve de la cintura para arriba y las piernas se dibujan dobladas.
  sentarse() {
    const piernas = this.add.graphics().setDepth(25);
    for (const [nombre, lado, pantalon] of [['mariana', -1, 0x2f4f78], ['camilo', 1, 0x35553a]]) {
      const s = this.quien[nombre];
      const x = MESA_X + lado * 50;
      s.stop().setFrame(0).setCrop(0, 0, 32, 25).setPosition(x, 209).setFlipX(lado < 0);
      const rodilla = x - lado * 22;
      piernas.fillStyle(0x17121c).fillRect(Math.min(x, rodilla) - 5, 184, Math.abs(rodilla - x) + 10, 12).fillRect(rodilla - 6, 190, 12, 27).fillRect(rodilla - 6 - (lado > 0 ? 5 : 0), 213, 17, 7);
      piernas.fillStyle(pantalon).fillRect(Math.min(x, rodilla) - 4, 185, Math.abs(rodilla - x) + 8, 10).fillRect(rodilla - 5, 190, 10, 24);
    }
    sonar('paso');
  }

  // Llega la comida: el balde de pollo y dos gaseosas.
  servir() {
    const g = this.add.graphics();
    g.fillStyle(0x17121c).fillTriangle(-13, -20, 13, -20, 9, 1).fillTriangle(-13, -20, 9, 1, -9, 1);
    g.fillStyle(0xf4f1ea).fillTriangle(-12, -19, 12, -19, 8, 0).fillTriangle(-12, -19, 8, 0, -8, 0);
    g.fillStyle(0xd32f2f).fillRect(-6, -19, 4, 19).fillRect(3, -19, 4, 19);
    g.fillStyle(0xc9822a).fillCircle(-7, -21, 5).fillCircle(1, -24, 6).fillCircle(8, -21, 5);
    for (const x of [-22, 22]) {
      g.fillStyle(0x17121c).fillRect(x - 5, -15, 10, 16);
      g.fillStyle(0xd32f2f).fillRect(x - 4, -14, 8, 14);
      g.fillStyle(0xf4f1ea).fillRect(x - 4, -9, 8, 3).fillRect(x + 1, -21, 2, 7);
    }
    const comida = this.add.container(MESA_X, 176, [g]).setDepth(31).setScale(0);
    this.tweens.add({ targets: comida, scale: 1, duration: 350, ease: 'Back.easeOut' });
    sonar('victoria');
  }
}
