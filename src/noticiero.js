import { sonar, musicaNoticiero } from './sonidos.js';
import Phaser from 'phaser';
import { ZOMBIS_DE_MARIANA } from './zombis-nuevos.js';
import { talla } from './tallas.js';

const EN_LAS_NOTICIAS = ['zombi', 'zombi_chica', 'zombi_balde', ...ZOMBIS_DE_MARIANA];

// La mini historia de antes del Nivel 1: un noticiero en pixel art.
// Los fondos se dibujan aquí mismo, cuadrito a cuadrito, en un lienzo de 400 x 225.
// Enter o Espacio pasa de noticia; Esc salta todo el noticiero.

const ANCHO = 400;
const ALTO = 225;
const ZOOM = 3;
const FUENTE = 'Consolas, "Courier New", monospace';

// ---------------------------------------------------------------------------
// Herramientas para dibujar "en píxeles" (sin bordes suaves).
// ---------------------------------------------------------------------------
export function pincel(ctx) {
  const r = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  // Polígono relleno, renglón por renglón.
  const poli = (puntos, color) => {
    const ys = puntos.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) {
      const cortes = [];
      for (let i = 0; i < puntos.length; i++) {
        const [x0, y0] = puntos[i];
        const [x1, y1] = puntos[(i + 1) % puntos.length];
        if (y0 > y + 0.5 !== y1 > y + 0.5) cortes.push(x0 + ((y + 0.5 - y0) / (y1 - y0)) * (x1 - x0));
      }
      cortes.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cortes.length; i += 2) r(cortes[i], y, Math.max(1, cortes[i + 1] - cortes[i]), 1, color);
    }
  };
  const circulo = (cx, cy, radio, color) => {
    for (let y = -radio; y <= radio; y++) {
      const m = Math.floor(Math.sqrt(radio * radio - y * y));
      r(cx - m, cy + y, m * 2 + 1, 1, color);
    }
  };
  const linea = (x0, y0, x1, y1, color, grosor = 1) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) r(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, grosor, grosor, color);
  };
  // Cielo en franjas, de arriba hacia abajo.
  const cielo = (colores, hasta) => {
    const alto = Math.ceil(hasta / colores.length);
    colores.forEach((c, i) => r(0, i * alto, ANCHO, alto, c));
  };
  // Nubes de humo: varios círculos juntos.
  const humo = (x, y, escala, color) => {
    [[0, 0, 9], [8, -7, 8], [3, -16, 10], [13, -24, 11], [9, -36, 13]].forEach(([dx, dy, rad]) =>
      circulo(x + dx * escala, y + dy * escala, Math.round(rad * escala), color),
    );
  };
  return { r, poli, circulo, linea, cielo, humo };
}

// ---------------------------------------------------------------------------
// Los dibujos de cada noticia.
// ---------------------------------------------------------------------------
export const FONDOS = {
  estudio({ r, poli, circulo, linea }) {
    r(0, 0, ANCHO, ALTO, '#14204a');
    for (let x = 0; x < ANCHO; x += 25) r(x, 0, 12, ALTO, '#182656');
    // Pantalla de atrás con un zombi y la palabra ALERTA.
    r(218, 30, 150, 94, '#05070f');
    r(222, 34, 142, 86, '#5a1220');
    for (let y = 36; y < 120; y += 4) r(222, y, 142, 1, '#6e1a2a');
    r(268, 62, 50, 44, '#6f9a58'); // cabeza
    r(268, 56, 50, 10, '#2e2620');
    r(276, 74, 10, 8, '#f4f0b0');
    r(302, 76, 8, 6, '#f4f0b0');
    r(280, 76, 3, 4, '#8a1020');
    r(304, 78, 3, 3, '#8a1020');
    r(280, 92, 28, 8, '#2a0c10');
    [282, 290, 300].forEach((x) => r(x, 92, 4, 3, '#e8e0c0'));
    r(262, 106, 62, 14, '#3c4a63');
    // Presentador.
    poli([[84, 172], [96, 120], [120, 110], [152, 110], [176, 120], [188, 172]], '#2b2f45'); // saco
    poli([[122, 110], [150, 110], [136, 148]], '#e9e9ef'); // camisa
    poli([[132, 114], [140, 114], [143, 140], [136, 148], [129, 140]], '#b3202c'); // corbata
    r(128, 98, 16, 14, '#c98d66'); // cuello
    r(114, 56, 44, 46, '#e0a57b'); // cara
    r(110, 74, 4, 12, '#e0a57b');
    r(158, 74, 4, 12, '#e0a57b');
    r(112, 48, 48, 14, '#3a2a22'); // pelo
    r(118, 44, 36, 6, '#3a2a22');
    r(112, 60, 6, 14, '#3a2a22');
    r(154, 60, 6, 14, '#3a2a22');
    r(122, 70, 10, 2, '#3a2a22'); // cejas
    r(140, 70, 10, 2, '#3a2a22');
    r(124, 75, 6, 5, '#ffffff');
    r(142, 75, 6, 5, '#ffffff');
    r(126, 76, 3, 4, '#20140e');
    r(144, 76, 3, 4, '#20140e');
    r(134, 80, 4, 8, '#c98d66'); // nariz
    // Escritorio.
    r(40, 150, 210, 8, '#8fa0c8');
    r(48, 158, 194, 60, '#39466e');
    r(60, 166, 170, 3, '#5c6ca0');
    r(92, 143, 30, 7, '#f4f4f4');
    r(170, 140, 6, 10, '#222'); // micrófono
    circulo(173, 137, 4, '#444');
    linea(8, 20, 40, 0, '#2c3d78', 3);
  },

  mundo({ r, poli, circulo, linea }) {
    r(0, 0, ANCHO, ALTO, '#0b2540');
    for (let x = 0; x < ANCHO; x += 40) r(x, 0, 1, ALTO, '#143a5e');
    for (let y = 8; y < ALTO; y += 32) r(0, y, ANCHO, 1, '#143a5e');
    const tierra = '#3f7d52';
    poli([[20, 40], [70, 24], [130, 28], [118, 52], [132, 62], [106, 80], [96, 98], [78, 88], [56, 82], [44, 60], [22, 56]], tierra); // Norteamérica
    poli([[96, 98], [108, 104], [102, 108]], tierra);
    poli([[108, 106], [130, 102], [156, 118], [148, 138], [132, 160], [122, 176], [116, 150], [104, 124]], tierra); // Suramérica
    poli([[142, 24], [170, 16], [164, 34], [150, 38]], tierra); // Groenlandia
    poli([[188, 44], [204, 32], [232, 30], [234, 52], [216, 62], [204, 58], [190, 66], [192, 54]], tierra); // Europa
    poli([[188, 74], [214, 68], [240, 76], [250, 96], [262, 98], [240, 124], [232, 148], [220, 150], [212, 118], [196, 108], [182, 90]], tierra); // África
    poli([[232, 30], [290, 18], [362, 26], [380, 44], [352, 58], [346, 80], [322, 92], [310, 76], [290, 100], [276, 80], [256, 86], [240, 68], [234, 52]], tierra); // Asia
    poli([[322, 122], [354, 114], [372, 130], [362, 148], [328, 144]], tierra); // Oceanía
    // Focos rojos del brote.
    [[66, 50], [110, 118], [132, 126], [204, 48], [222, 88], [296, 50], [334, 60], [344, 132], [88, 70], [252, 62]].forEach(([x, y]) => {
      circulo(x, y, 7, '#7a1f28');
      circulo(x, y, 4, '#e8323c');
      r(x - 1, y - 1, 2, 2, '#ffd0c0');
    });
    linea(110, 118, 204, 48, '#e8323c');
    linea(66, 50, 204, 48, '#e8323c');
    linea(204, 48, 334, 60, '#e8323c');
  },

  paris({ r, poli, linea, cielo, humo }) {
    cielo(['#2a1f3d', '#45264a', '#6b2f4c', '#964048', '#bd5a42', '#d87c46'], 168);
    humo(60, 140, 1.4, '#3b2c3a');
    humo(330, 148, 1.1, '#3b2c3a');
    // Edificios de París.
    for (let x = 0; x < ANCHO; x += 34) {
      const h = 26 + ((x * 7) % 17);
      r(x, 168 - h, 31, h, '#2e2333');
      poli([[x, 168 - h], [x + 6, 160 - h], [x + 25, 160 - h], [x + 31, 168 - h]], '#1f1826');
      for (let i = 4; i < 28; i += 9) r(x + i, 174 - h, 3, 5, (x + i) % 5 ? '#f0b455' : '#160f1a');
    }
    // La torre Eiffel.
    const hierro = '#171018';
    poli([[148, 180], [186, 104], [196, 104], [176, 180]], hierro);
    poli([[252, 180], [214, 104], [204, 104], [224, 180]], hierro);
    poli([[170, 148], [184, 136], [216, 136], [230, 148], [220, 150], [200, 141], [180, 150]], hierro);
    r(176, 128, 48, 7, hierro);
    poli([[186, 104], [196, 52], [204, 52], [214, 104]], hierro);
    r(182, 100, 36, 6, hierro);
    poli([[196, 52], [199, 18], [201, 18], [204, 52]], hierro);
    r(193, 48, 14, 5, hierro);
    r(199, 6, 2, 14, hierro);
    for (let y = 60; y < 98; y += 9) linea(192, y, 208, y + 8, '#6b2f4c');
    r(0, 168, ANCHO, 57, '#241c28');
  },

  egipto({ r, poli, circulo, cielo, humo }) {
    cielo(['#5a3a52', '#8a4a50', '#b96a4a', '#dc8f4c', '#efb45a', '#f6d076'], 150);
    circulo(320, 56, 20, '#fbe7a0');
    humo(96, 130, 1.3, '#6a4a48');
    const piramide = (x, base, ancho, alto) => {
      poli([[x - ancho / 2, base], [x, base - alto], [x + ancho * 0.12, base]], '#c99a52');
      poli([[x + ancho * 0.12, base], [x, base - alto], [x + ancho / 2, base]], '#8a6236');
      for (let y = base - 8; y > base - alto + 8; y -= 9) {
        const m = (ancho / 2) * (1 - (base - y) / alto);
        r(x - m, y, m + m * 0.2, 1, '#a87c42');
      }
    };
    piramide(250, 156, 190, 110);
    piramide(120, 156, 130, 76);
    piramide(352, 156, 84, 50);
    r(0, 154, ANCHO, 71, '#d9a95c');
    for (let x = 0; x < ANCHO; x += 23) r(x, 168 + ((x * 3) % 40), 12, 2, '#b98a48');
  },

  libertad({ r, poli, circulo, cielo, humo, linea }) {
    cielo(['#101c30', '#17304a', '#1f465c', '#2d5c68', '#43746c', '#5c8870'], 160);
    // Ciudad en llamas al fondo.
    for (let x = 0; x < ANCHO; x += 22) {
      const h = 30 + ((x * 13) % 46);
      r(x, 160 - h, 19, h, '#0f1b28');
      for (let y = 164 - h; y < 154; y += 8) r(x + 4 + (y % 3) * 4, y, 3, 3, '#e8a84a');
    }
    humo(56, 118, 1.3, '#2a3440');
    humo(340, 108, 1.5, '#2a3440');
    r(0, 160, ANCHO, 65, '#1c3a50');
    for (let i = 0; i < 90; i++) r((i * 61) % ANCHO, 164 + ((i * 17) % 40), 10, 1, '#3a6478');
    // Pedestal y estatua.
    poli([[164, 180], [174, 136], [226, 136], [236, 180]], '#8a7f6a');
    r(170, 130, 60, 7, '#a89c84');
    const verde = '#6fb8a2';
    const sombra = '#468a7a';
    poli([[182, 130], [188, 76], [200, 68], [214, 78], [220, 130]], verde);
    poli([[202, 70], [214, 78], [220, 130], [206, 130]], sombra);
    circulo(200, 58, 10, verde);
    [-14, -8, 0, 8, 14].forEach((dx) => linea(200 + dx * 0.4, 50, 200 + dx, 38, verde, 2));
    r(196, 56, 3, 2, '#1c3a40');
    r(203, 56, 3, 2, '#1c3a40');
    linea(210, 80, 228, 40, verde, 7); // brazo en alto
    r(228, 30, 12, 8, sombra);
    poli([[228, 30], [230, 12], [235, 20], [240, 10], [241, 30]], '#ffb030');
    r(232, 22, 5, 8, '#ffe070');
    poli([[182, 88], [196, 92], [190, 110], [178, 106]], sombra); // tabla
  },

  cristo({ r, poli, circulo, cielo, humo }) {
    cielo(['#1d2450', '#343070', '#5c3c7c', '#8c4a74', '#b8605e', '#d8844e'], 190);
    humo(56, 168, 1.2, '#382c48');
    humo(344, 172, 1.3, '#382c48');
    poli([[0, 200], [60, 150], [110, 168], [170, 118], [230, 118], [290, 164], [340, 142], [400, 186], [400, 225], [0, 225]], '#1c3a30');
    poli([[120, 225], [180, 118], [220, 118], [290, 225]], '#244a3a');
    const piedra = '#e4e0d4';
    const sombra = '#aaa598';
    r(188, 106, 24, 13, sombra);
    poli([[190, 108], [193, 46], [207, 46], [210, 108]], piedra);
    poli([[200, 46], [207, 46], [210, 108], [202, 108]], sombra);
    poli([[128, 56], [193, 46], [193, 60], [130, 62]], piedra); // brazo izquierdo
    poli([[207, 46], [272, 56], [270, 62], [207, 60]], piedra); // brazo derecho
    r(122, 56, 8, 8, piedra);
    r(270, 56, 8, 8, piedra);
    circulo(200, 36, 8, piedra);
    r(196, 28, 9, 3, sombra);
    // Ciudad y playa abajo.
    for (let i = 0; i < 70; i++) r((i * 53) % ANCHO, 196 + ((i * 11) % 20), 4, 4, i % 3 ? '#f0b455' : '#e8e0c0');
  },

  icesi({ r, poli, cielo, humo }) {
    cielo(['#2c2438', '#4a2c40', '#703844', '#984a44', '#b86244'], 90);
    humo(52, 76, 1.2, '#382a34');
    humo(352, 84, 1.0, '#382a34');
    // Edificio de ladrillo con ventanas, como el de la universidad.
    r(40, 50, 320, 118, '#8e3b2a');
    for (let y = 54; y < 168; y += 5) r(40, y, 320, 1, '#a44a34');
    r(34, 44, 332, 8, '#b9aa92');
    for (const y of [88, 126]) r(34, y, 332, 8, '#b9aa92');
    for (const y of [58, 98, 136]) {
      for (let x = 56; x < 340; x += 42) {
        r(x, y, 28, 24, '#20242e');
        r(x + 2, y + 2, 11, 20, (x + y) % 4 ? '#7fa2b8' : '#e8c060');
        r(x + 15, y + 2, 11, 20, '#5c7c94');
      }
    }
    r(164, 30, 72, 20, '#1d2c5c');
    ['I', 'C', 'E', 'S', 'I'].forEach((letra, i) => {
      const formas = {
        I: ['111', '010', '010', '010', '111'],
        C: ['111', '100', '100', '100', '111'],
        E: ['111', '100', '110', '100', '111'],
        S: ['111', '100', '111', '001', '111'],
      };
      formas[letra].forEach((fila, j) =>
        [...fila].forEach((v, k) => v === '1' && r(172 + i * 12 + k * 3, 33 + j * 3, 3, 3, '#ffffff')),
      );
    });
    poli([[0, 168], [400, 168], [400, 225], [0, 225]], '#3a3440');
    r(0, 168, ANCHO, 3, '#6a6270');
  },

  estatica({ r }) {
    r(0, 0, ANCHO, ALTO, '#101010');
    for (let y = 0; y < ALTO; y += 2) {
      for (let x = 0; x < ANCHO; x += 3) {
        const g = Math.floor(Math.random() * 190);
        r(x, y, 3, 2, `rgb(${g},${g},${g})`);
      }
    }
    r(110, 92, 180, 34, '#000000');
  },
};

// Lo que se cuenta en cada noticia. `zombis`: dónde aparece cada uno: [x, y, tamaño, dirección].
const NOTICIAS = [
  {
    fondo: 'estudio',
    titular: 'ÚLTIMA HORA',
    texto: 'Buenas noches. Interrumpimos la programación: un virus desconocido está convirtiendo a las personas en zombis.',
  },
  {
    fondo: 'mundo',
    titular: 'EL BROTE SE EXTIENDE',
    texto: 'En pocas horas los contagios llegaron a todos los continentes. Nadie sabe dónde empezó.',
  },
  {
    fondo: 'paris',
    titular: 'PARÍS, FRANCIA',
    texto: 'Las calles alrededor de la Torre Eiffel fueron tomadas. Se pide no salir de casa.',
    zombis: [[28, 166, 1.4, 1], [70, 163, 1.1, 1], [108, 166, 1.3, 1], [292, 165, 1.2, -1], [340, 166, 1.5, -1], [380, 162, 1, -1]],
  },
  {
    fondo: 'egipto',
    titular: 'GIZA, EGIPTO',
    texto: 'Junto a las pirámides, cientos de infectados avanzan por el desierto.',
    zombis: [[20, 160, 0.6, 1], [42, 164, 0.8, 1], [58, 158, 0.6, 1], [80, 166, 0.9, 1], [102, 161, 0.7, 1], [126, 165, 0.8, 1], [148, 159, 0.6, 1], [170, 164, 0.8, 1], [196, 166, 1, 1]],
  },
  {
    fondo: 'libertad',
    titular: 'NUEVA YORK, ESTADOS UNIDOS',
    texto: 'La ciudad arde y la Estatua de la Libertad quedó en zona de cuarentena.',
    zombis: [[30, 165, 1.3, 1], [96, 158, 0.7, 1], [146, 166, 1.1, 1], [262, 166, 1, -1], [318, 160, 0.7, -1], [370, 166, 1.6, -1]],
  },
  {
    fondo: 'cristo',
    titular: 'RÍO DE JANEIRO, BRASIL',
    texto: 'Desde el Cristo Redentor, los sobrevivientes piden ayuda por radio.',
    zombis: [[38, 164, 0.7, 1], [76, 160, 0.6, 1], [118, 166, 0.8, 1], [154, 140, 0.5, 1], [250, 144, 0.5, -1], [300, 162, 0.7, -1], [346, 150, 0.6, -1]],
  },
  {
    fondo: 'icesi',
    titular: 'CALI, COLOMBIA',
    texto: 'Y atención: fuentes aseguran que todo comenzó aquí, en la Universidad Icesi. Hay estudiantes atrapados...',
    zombis: [[70, 121, 0.55, -1], [196, 83, 0.55, 1], [280, 160, 0.6, -1], [44, 166, 1, 1], [120, 166, 1.2, 1], [232, 166, 1.1, -1], [356, 166, 1.3, -1]],
  },
  {
    fondo: 'estatica',
    titular: null,
    texto: '¡Un momento... hay alguien en el estudio! ¡Corran! ¡Co...!',
    centro: 'SEÑAL PERDIDA',
  },
];

export default class EscenaNoticiero extends Phaser.Scene {
  constructor() {
    super('noticiero');
  }

  preload() {
    this.load.spritesheet('zombi', 'assets/personajes/zombi.png', { frameWidth: 34, frameHeight: 38 });
    for (const v of ['zombi_chica', 'zombi_balde']) {
      this.load.spritesheet(v, `assets/personajes/${v}.png`, { frameWidth: 34, frameHeight: 42 });
    }
    for (const v of ZOMBIS_DE_MARIANA) {
      this.load.spritesheet(v, `assets/personajes/${v}.png`, { frameWidth: 44, frameHeight: 44 });
    }
  }

  create() {
    for (const [nombre, dibujar] of Object.entries(FONDOS)) {
      const clave = 'noticia-' + nombre;
      if (this.textures.exists(clave)) continue;
      const lienzo = this.textures.createCanvas(clave, ANCHO, ALTO);
      dibujar(pincel(lienzo.getContext()));
      lienzo.refresh();
    }
    for (const v of EN_LAS_NOTICIAS) {
      if (!this.anims.exists('noticia-' + v)) {
        this.anims.create({
          key: 'noticia-' + v,
          frames: this.anims.generateFrameNumbers(v, { start: 1, end: 4 }),
          frameRate: 5,
          repeat: -1,
        });
      }
    }

    this.cameras.main.setOrigin(0, 0).setZoom(ZOOM);
    const texto = (x, y, t, tam, color, extra = {}) =>
      this.add.text(x, y, t, { fontFamily: FUENTE, fontSize: `${tam}px`, color, resolution: ZOOM, ...extra });

    this.fondo = this.add.image(0, 0, 'noticia-estudio').setOrigin(0);
    this.caminantes = [];

    // La boca del presentador (se abre y se cierra mientras habla).
    this.boca = this.add.rectangle(129, 92, 15, 2, 0x6a2020).setOrigin(0).setDepth(1);

    // Marcos del noticiero: canal, "EN VIVO", titular, subtítulos y cinta.
    this.add.rectangle(8, 8, 74, 14, 0xc4202c).setOrigin(0).setDepth(5);
    texto(14, 10, 'NOTICIAS 24', 9, '#ffffff', { fontStyle: 'bold' }).setDepth(6);
    this.vivo = texto(ANCHO - 8, 9, '● EN VIVO', 9, '#ff4a50', { fontStyle: 'bold', backgroundColor: '#000000', padding: { x: 3, y: 1 } })
      .setOrigin(1, 0)
      .setDepth(6);
    this.bandaTitular = this.add.rectangle(0, 167, 210, 13, 0xc4202c).setOrigin(0).setDepth(5);
    this.titular = texto(10, 168, '', 9, '#ffffff', { fontStyle: 'bold' }).setDepth(6);
    this.add.rectangle(0, 180, ANCHO, 31, 0x081030, 0.92).setOrigin(0).setDepth(5);
    this.subtitulo = texto(10, 183, '', 9, '#ffffff', { wordWrap: { width: ANCHO - 20 }, lineSpacing: 1 }).setDepth(6);
    this.add.rectangle(0, 211, ANCHO, 14, 0xf2c230).setOrigin(0).setDepth(5);
    this.cinta = texto(
      ANCHO,
      213,
      'QUÉDESE EN CASA  •  NO SE ACERQUE A LOS INFECTADOS  •  LOS AEROPUERTOS CIERRAN  •  SE DECLARA EMERGENCIA MUNDIAL  •  ',
      9,
      '#14100a',
      { fontStyle: 'bold' },
    ).setDepth(6);
    this.centro = texto(ANCHO / 2, 109, '', 16, '#ffffff', { fontStyle: 'bold' }).setOrigin(0.5).setDepth(6);
    texto(ANCHO - 8, 169, 'Enter: seguir · Esc: saltar', 7, '#ffffff', { backgroundColor: '#000000', padding: { x: 2, y: 1 } })
      .setOrigin(1, 0)
      .setDepth(6);

    const K = Phaser.Input.Keyboard.KeyCodes;
    this.teclasSeguir = [this.input.keyboard.addKey(K.ENTER), this.input.keyboard.addKey(K.SPACE)];
    this.teclaSaltar = this.input.keyboard.addKey(K.ESC);

    // El navegador no deja sonar nada hasta que hagan clic o toquen una tecla.
    this.avisoSonido = texto(ANCHO / 2, 30, 'Haz clic para activar el sonido', 8, '#ffd54a', { backgroundColor: '#000000', padding: { x: 4, y: 2 } })
      .setOrigin(0.5, 0)
      .setDepth(7);
    this.apagarMusica = null;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.callarMusica());

    this.pos = 0;
    this.terminado = false;
    this.mostrar();
  }

  mostrar() {
    const n = NOTICIAS[this.pos];
    this.fondo.setTexture('noticia-' + n.fondo);
    this.boca.setVisible(n.fondo === 'estudio');
    this.titular.setText(n.titular || '');
    this.bandaTitular.setVisible(!!n.titular);
    this.centro.setText(n.centro || '');
    this.cameras.main.flash(180, 255, 255, 255);
    sonar(n.fondo === 'estatica' ? 'estatica' : 'noticia');

    for (const z of this.caminantes) z.destroy();
    this.caminantes = [];
    if (n.zombis) {
      // Cada noticia tiene sus propios sitios, tamaños (lejos o cerca) y orden de personajes.
      n.zombis.forEach(([x, y, escala, dir], i) => {
        // Van rotando para que en las noticias salgan todos.
        const tipo = EN_LAS_NOTICIAS[(i + this.pos * 5) % EN_LAS_NOTICIAS.length];
        const m = talla(tipo);
        const z = this.add
          .sprite(x, y, tipo)
          .setOrigin(0.5, m.pies / m.cuadro)
          .setScale((escala * 36) / m.alto)
          .setDepth(2 + escala)
          .setFlipX(dir > 0); // el dibujo mira a la izquierda
        z.velocidad = dir * Phaser.Math.Between(4, 9) * escala;
        z.play({ key: 'noticia-' + tipo, startFrame: i % 4 });
        this.caminantes.push(z);
      });
    }

    // "Escribiendo": el texto aparece letra por letra.
    this.letras = 0;
    this.completo = n.texto;
    this.subtitulo.setText('');
    this.escrito = null;
    this.inicio = this.time.now;
  }

  siguiente() {
    this.pos++;
    if (this.pos >= NOTICIAS.length) {
      this.terminar();
      return;
    }
    this.mostrar();
  }

  terminar() {
    if (this.terminado) return;
    this.terminado = true;
    this.callarMusica();
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('EscenaPrueba'));
  }

  callarMusica() {
    if (this.apagarMusica) this.apagarMusica();
    this.apagarMusica = null;
  }

  update(tiempo, delta) {
    if (this.terminado) return;
    if (!this.apagarMusica) {
      this.apagarMusica = musicaNoticiero(); // apenas el navegador deje, empieza
      if (this.apagarMusica) this.avisoSonido.destroy();
    }
    if (Phaser.Input.Keyboard.JustDown(this.teclaSaltar)) {
      this.terminar();
      return;
    }

    const n = Math.min(this.completo.length, Math.floor((this.time.now - this.inicio) / 28));
    if (this.escrito === null && n !== this.letras) {
      this.letras = n;
      this.subtitulo.setText(this.completo.slice(0, n));
    }
    if (this.escrito === null && n >= this.completo.length) this.escrito = this.time.now;

    // Enter: si todavía está escribiendo, muestra todo; si ya terminó, pasa a la siguiente.
    const pulsada = this.teclasSeguir.map((k) => Phaser.Input.Keyboard.JustDown(k)).some(Boolean);
    if (pulsada && this.escrito === null) {
      this.subtitulo.setText(this.completo);
      this.escrito = this.time.now;
    } else if (pulsada || (this.escrito !== null && this.time.now - this.escrito > 3500)) {
      this.siguiente();
      return;
    }

    const hablando = this.escrito === null;
    this.boca.height = hablando && Math.floor(tiempo / 110) % 2 ? 6 : 2;
    this.boca.setSize(15, this.boca.height);
    this.vivo.setAlpha(Math.floor(tiempo / 500) % 2 ? 1 : 0.6);
    this.cinta.x -= delta * 0.04;
    if (this.cinta.x < -this.cinta.width) this.cinta.x = ANCHO;

    for (const z of this.caminantes) {
      z.x += (z.velocidad * delta) / 1000;
      if (z.x < -20) z.x = ANCHO + 20;
      if (z.x > ANCHO + 20) z.x = -20;
    }
  }
}
