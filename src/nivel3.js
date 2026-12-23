import Phaser from 'phaser';
import { globoPixel, ESCALA_GLOBO } from './globo-pixel.js';

// Nivel 3: la carretera. Por ahora solo está el comienzo: la charla dentro del carro.
// Enter o Espacio pasa a la siguiente frase.

const ANCHO = 400;
const ALTO = 225;
const ZOOM = 3;

// [quién habla, qué dice]
const CHARLA = [
  ['camilo', 'Bueno... ¿y ahora qué hacemos?'],
  ['mariana', 'Primero, salir de la universidad.'],
  ['camilo', '¿Y a dónde vamos?'],
  ['mariana', 'Todavía no sé, pero quedarnos quietos no es opción.'],
  ['camilo', 'Amor... la calle está llena de zombis.'],
  ['mariana', '¡Llegó mi momento! Esperé toda mi vida para atropellar zombis.'],
  ['camilo', 'Listo... yo les disparo a los grandes.'],
  ['mariana', '¡Agárrate!'],
];

// Dibuja lo que se ve desde el asiento de atrás.
function pintarInterior(ctx) {
  const r = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const poli = (color, puntos) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    puntos.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.fill();
  };

  // Afuera, por el parabrisas: cielo de atardecer con humo, edificios y la calle.
  ['#3b2240', '#5e2c46', '#8a3b42', '#b8553c', '#dd7c3e', '#efa24c'].forEach((c, i) => r(c, 0, i * 20, ANCHO, 20));
  for (let x = 0; x < ANCHO; x += 34) {
    const h = 34 + ((x * 11) % 43);
    r('#241a2b', x, 112 - h, 31, h);
    for (let y = 116 - h; y < 106; y += 9) {
      for (let v = 4; v < 26; v += 8) r((x + y + v) % 7 ? '#120c18' : '#f0b455', x + v, y, 4, 5);
    }
    if (x % 3 === 0) {
      // Edificios en llamas.
      r('#ff7a1f', x + 6, 112 - h - 7, 18, 7);
      r('#ffb52e', x + 10, 112 - h - 12, 8, 8);
      r('#ffe070', x + 12, 112 - h - 6, 4, 6);
      [0, 1, 2].forEach((i) => r('rgba(40,30,40,0.6)', x + 8 + i * 7, 112 - h - 24 - i * 12, 14 + i * 4, 12));
    }
  }
  r('#34323a', 0, 112, ANCHO, 60);
  poli('#77736f', [[0, 112], [120, 112], [0, 160]]); // andenes
  poli('#77736f', [[280, 112], [400, 112], [400, 160]]);
  for (let i = 0; i < 4; i++) r('#f2d04a', 198 - i, 116 + i * 14, 4 + i * 2, 7);

  // La carrocería: techo, parales y tablero.
  r('#17181d', 0, 0, ANCHO, 16);
  poli('#17181d', [[0, 0], [52, 0], [18, 150], [0, 150]]);
  poli('#17181d', [[400, 0], [348, 0], [382, 150], [400, 150]]);
  r('#2b2d35', 0, 16, ANCHO, 2);
  r('#101115', 182, 16, 36, 14); // espejo
  r('#8aa0b0', 185, 19, 30, 8);
  poli('#24262e', [[0, 146], [40, 138], [360, 138], [400, 146], [400, 225], [0, 225]]);
  r('#3a3d48', 40, 138, 320, 3);
  r('#101115', 172, 148, 56, 26); // radio
  r('#46d27a', 178, 153, 44, 7);
  [182, 196, 210].forEach((x) => r('#8a8f9c', x, 164, 8, 5));

  // El volante, frente a Mariana.
  ctx.strokeStyle = '#0c0d10';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(108, 170, 57, 0, Math.PI * 2);
  ctx.stroke();
  r('#0c0d10', 53, 167, 110, 7);
}

// El espaldar de un asiento (va delante de cada personaje).
function pintarAsiento(ctx) {
  const r = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  r('#14151a', 14, 0, 72, 90);
  r('#14151a', 4, 8, 92, 82);
  r('#4a4038', 18, 4, 64, 86);
  r('#4a4038', 8, 12, 84, 78);
  r('#5a4e44', 26, 16, 48, 70);
  for (let y = 24; y < 80; y += 12) r('#4a4038', 30, y, 40, 2);
}

export default class EscenaNivel3 extends Phaser.Scene {
  constructor() {
    super('Nivel3');
  }

  preload() {
    for (const n of ['mariana', 'camilo']) {
      this.load.spritesheet(`${n}_poses`, `assets/personajes/${n}_poses.png`, { frameWidth: 32, frameHeight: 32 });
    }
    this.load.spritesheet('zombi', 'assets/personajes/zombi.png', { frameWidth: 34, frameHeight: 38 });
  }

  create(datos) {
    if (!this.anims.exists('calle-zombi')) {
      this.anims.create({ key: 'calle-zombi', frames: this.anims.generateFrameNumbers('zombi', { start: 1, end: 4 }), frameRate: 5, repeat: -1 });
    }
    for (const [clave, w, h, pintar] of [
      ['interior', ANCHO, ALTO, pintarInterior],
      ['asiento', 100, 90, pintarAsiento],
    ]) {
      if (this.textures.exists(clave)) continue;
      const lienzo = this.textures.createCanvas(clave, w, h);
      pintar(lienzo.getContext());
      lienzo.refresh();
    }

    this.cameras.main.setOrigin(0, 0).setZoom(ZOOM).fadeIn(600, 0, 0, 0);
    this.vidas = datos.vidas;
    const carro = this.add.container(0, 0, [this.add.image(0, 0, 'interior').setOrigin(0)]);

    // Zombis afuera, en la calle y los andenes.
    [[68, 134, 0.7], [150, 118, 0.4], [196, 114, 0.3], [236, 121, 0.45], [334, 136, 0.75]].forEach(([x, y, escala], i) => {
      const z = this.add.sprite(x, y, 'zombi').setOrigin(0.5, 1).setScale(escala).setFlipX(x < ANCHO / 2);
      z.play({ key: 'calle-zombi', startFrame: i % 4 });
      carro.add(z);
    });

    // Los dos de espaldas, cada uno en su asiento. Mariana maneja (izquierda).
    this.quien = {};
    for (const [nombre, x] of [['mariana', 108], ['camilo', 292]]) {
      // Cuadro 1 = de espaldas.
      const persona = this.add.sprite(x, 190, `${nombre}_poses`, 1).setOrigin(0.5, 1).setScale(4);
      const asiento = this.add.image(x, ALTO + 8, 'asiento').setOrigin(0.5, 1);
      carro.add([persona, asiento]);
      this.quien[nombre] = persona;
    }

    // El carro tiembla un poquito: el motor está prendido.
    this.tweens.add({ targets: carro, y: 1, duration: 90, yoyo: true, repeat: -1 });
    this.add
      .text(ANCHO - 6, ALTO - 5, 'Enter: seguir', { fontFamily: 'monospace', fontSize: '7px', color: '#ffffff', backgroundColor: '#000000', resolution: ZOOM })
      .setOrigin(1, 1);

    const K = Phaser.Input.Keyboard.KeyCodes;
    this.teclas = [this.input.keyboard.addKey(K.ENTER), this.input.keyboard.addKey(K.SPACE)];
    this.frase = -1;
    this.globo = null;
    this.acabado = false;
    this.siguiente();
  }

  siguiente() {
    if (this.globo) this.globo.destroy();
    this.frase++;
    this.desde = this.time.now;
    if (this.frase >= CHARLA.length) {
      this.terminar();
      return;
    }
    const [nombre, texto] = CHARLA[this.frase];
    const persona = this.quien[nombre];
    this.globo = globoPixel(this, texto).setPosition(persona.x + 8, 78).setScale(0);
    this.tweens.add({ targets: this.globo, scale: ESCALA_GLOBO, duration: 220, ease: 'Back.easeOut' });
  }

  terminar() {
    this.acabado = true;
    this.globo = null;
    this.add.rectangle(0, 0, ANCHO, ALTO, 0x000000, 0.75).setOrigin(0).setDepth(20);
    this.add
      .text(ANCHO / 2, ALTO / 2, 'Nivel 3: la carretera\n(continuará...)', { fontFamily: 'monospace', fontSize: '14px', color: '#ffd54a', align: 'center', resolution: ZOOM })
      .setOrigin(0.5)
      .setDepth(21);
  }

  update() {
    if (this.acabado) return;
    const pulsada = this.teclas.map((k) => Phaser.Input.Keyboard.JustDown(k)).some(Boolean);
    if (pulsada || this.time.now - this.desde > 4500) this.siguiente();
  }
}
