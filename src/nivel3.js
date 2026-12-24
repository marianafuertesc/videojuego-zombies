import Phaser from 'phaser';
import { MARIANA, EN_LINEA } from './modo.js';
import { talla } from './tallas.js';
import { ZOMBIS_DE_MARIANA } from './zombis-nuevos.js';
import { globoPixel, ESCALA_GLOBO } from './globo-pixel.js';
import { sonar } from './sonidos.js';
import { jugarSolo } from './demo.js';

const DEMO = new URLSearchParams(window.location.search).has('demo');

// Nivel 3: la carretera. Maneja Mariana y dispara Camilo; con el botón CONFIG (o la
// tecla C) se pueden cambiar los papeles.
// Se maneja con el teclado (Mariana A / D; Camilo las flechas) y quien dispara apunta con el
// mouse y dispara con clic derecho.
// Botones del tablero: 1 granada, 2 pito, 3 luces.
//
// Truco para que se vea "en profundidad": cada cosa tiene una distancia z. Entre más
// cerca (z pequeña), más abajo y más grande se dibuja. Al avanzar, todas las z bajan.

const ANCHO = 400;
const ALTO = 225;
const ZOOM = 3;
const HORIZONTE = 70;
const CAMARA = 900; // qué tan "alta" va la cámara
const LEJOS = 130; // hasta dónde se ve
const CHOQUE = 7.5; // distancia a la que las cosas tocan el carro
const VELOCIDAD = 24; // distancia por segundo
const META = 1500;
const DANO_ZOMBI = 4; // cada atropellado abolla un poco el carro
const DANO_CHOQUE = 20; // chocar con una barrera (contra un carro se pierde de una)
const DANO_GIGANTE = 35; // dejar que un zombi gigante llegue hasta el carro
const ZONA_GRANADA = 36; // a qué distancia cae la granada
const BALAS = 120; // cargador de la ametralladora (se recarga solo, poco a poco)
const GLOBO_MAX = ANCHO - 112; // para que el globo no se salga por la derecha
const CONTROLES = {
  mariana: { izq: 'A', der: 'D', manejar: 'A / D' },
  camilo: { izq: 'LEFT', der: 'RIGHT', manejar: 'flechas ← →' },
};
const CAMARA_SIGUE = 0.4; // cuánto se mueve la vista con el carro (el resto se mueve el carro)

const yDe = (z) => HORIZONTE + CAMARA / z;
const anchoDe = (y) => (y - HORIZONTE) * 1.5 + 4; // media carretera a la altura y

// Lo que hablan apenas se montan al carro, antes de las instrucciones (se pasa con Enter).
const CHARLA_CARRO = [
  ['camilo', 'Mariana, conduce. ¡Tenemos que salir de aquí!'],
  ['mariana', 'Amor, necesitaremos municiones para las armas.'],
  ['camilo', 'En mi apartamento hay municiones.'],
  ['mariana', 'Ok, amor. Vamos para allá.'],
];
// El camino por tramos. `hasta` = porcentaje del recorrido; `lados` = lo que se ve a los
// lados en ese tramo. Para agregar un lugar nuevo: se dibuja y se pone aquí.
const TRAMOS = [
  { hasta: 0.18, nombre: 'Centro en llamas', lados: ['edificio-a', 'edificio-b'], tierra: [0x2c3128, 0x323830] },
  { hasta: 0.34, nombre: 'Barrio de casas', lados: ['casa-a', 'casa-b', 'casa-a', 'arbol'], tierra: [0x3f5a32, 0x48663a] },
  { hasta: 0.5, nombre: 'Los parques', lados: ['parque', 'arbol', 'parque', 'palma'], tierra: [0x2f6a34, 0x397a3e] },
  // La UAO no se repite por pedazos: a la izquierda va una sola fachada larga (dibujarUAO).
  { hasta: 0.7, nombre: 'La UAO', izq: ['nada'], lados: ['arbol', 'palma', 'parque'], tierra: [0x3f5a32, 0x48663a] },
  { hasta: 0.86, nombre: 'Zona de tiendas', lados: ['gasolinera', 'tienda', 'arbol'], tierra: [0x4a463c, 0x545044] },
  { hasta: 9, nombre: 'Llegando donde Camilo', lados: ['conjunto', 'palma'], tierra: [0x3f5a32, 0x48663a] },
];
const tramoDe = (distancia) => TRAMOS.find((t) => distancia / META < t.hasta);
const texturaLado = (distancia, lado) => {
  const tramo = tramoDe(distancia);
  return Phaser.Math.RND.pick((lado < 0 && tramo.izq) || tramo.lados);
};

// El cielo empieza azul clarito y termina oscuro, como de anochecer (6 franjas).
const CIELO_DIA = [0x6db8f0, 0x84c6f4, 0x9bd2f7, 0xb2def9, 0xc9e9fb, 0xe0f4fd];
const CIELO_NOCHE = [0x2b1d3c, 0x4a2545, 0x702f46, 0x9c4440, 0xcc683c, 0xee9a48];
const mezclar = (a, b, k) =>
  [16, 8, 0].reduce((color, bits) => color | (Math.round(((a >> bits) & 255) * (1 - k) + ((b >> bits) & 255) * k) << bits), 0);

const BOTONES = [
  { id: 'granada', tecla: 'ONE', numero: '1', nombre: 'GRANADA', x: 140 },
  { id: 'pito', tecla: 'TWO', numero: '2', nombre: 'PITO', x: 200 },
  { id: 'luces', tecla: 'THREE', numero: '3', nombre: 'LUCES', x: 260 },
];

// --- Dibujos hechos con código -------------------------------------------------------
function lienzo(escena, clave, ancho, alto, pintar) {
  if (escena.textures.exists(clave)) return;
  const t = escena.textures.createCanvas(clave, ancho, alto);
  const ctx = t.getContext();
  pintar((color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  });
  t.refresh();
}

function crearDibujos(escena) {
  // La ciudad del fondo: pequeña y lejos, con incendios.
  lienzo(escena, 'ciudad', ANCHO, 42, (r) => {
    for (let x = 0; x < ANCHO; x += 13) {
      const h = 9 + ((x * 7) % 23);
      r('#2a1d33', x, 42 - h, 12, h);
      for (let y = 45 - h; y < 40; y += 4) for (let v = 2; v < 10; v += 4) if ((x + y + v) % 9 < 2) r('#f0b455', x + v, y, 1, 2);
      if ((x / 13) % 4 === 1) {
        r('#ff6a1a', x + 2, 40 - h, 8, 3);
        r('#ffc43a', x + 4, 37 - h, 4, 4);
        r('rgba(50,35,50,0.7)', x + 3, 30 - h, 7, 6);
      }
    }
  });
  // Dos edificios para los lados de la calle.
  for (const [clave, pared] of [['edificio-a', '#6b3a34'], ['edificio-b', '#3f4458']]) {
    lienzo(escena, clave, 48, 76, (r) => {
      r('#17121c', 0, 4, 48, 72);
      r(pared, 2, 6, 44, 70);
      for (let y = 12; y < 62; y += 13) {
        for (let x = 6; x < 42; x += 13) r((x * y) % 5 === 0 ? '#f0b455' : '#17121c', x, y, 9, 8);
      }
      r('#ff6a1a', 6, 34, 9, 8); // una ventana en llamas
      r('#ffc43a', 8, 30, 5, 8);
      r('#ff6a1a', 28, 2, 14, 6);
      r('#ffc43a', 32, 0, 6, 6);
      r('#17121c', 18, 62, 12, 14);
    });
  }
  lienzo(escena, 'poste', 16, 60, (r) => {
    r('#1a1a20', 7, 4, 3, 56);
    r('#1a1a20', 2, 2, 8, 4);
    r('#ffe9a0', 2, 6, 5, 3);
  });
  // Casas.
  for (const [clave, pared, techo] of [['casa-a', '#d9b16a', '#8e3b2a'], ['casa-b', '#7fa7b8', '#4a3a52']]) {
    lienzo(escena, clave, 56, 46, (r) => {
      for (let i = 0; i < 14; i++) r(techo, 14 - i, 4 + i, 28 + i * 2, 1);
      r('#17121c', 4, 18, 48, 28);
      r(pared, 6, 18, 44, 26);
      r('#5a3a26', 24, 28, 10, 16);
      r('#2b3a48', 10, 24, 10, 9);
      r('#2b3a48', 38, 24, 10, 9);
      r('#17121c', 14, 24, 1, 9);
      r('#6b4a2a', 36, 27, 14, 2); // tablas en la ventana
    });
  }
  lienzo(escena, 'arbol', 48, 66, (r) => {
    r('#4a3020', 21, 36, 7, 30);
    for (const [x, y, w, h, c] of [[6, 14, 36, 24, '#23552a'], [12, 4, 24, 16, '#2e6e34'], [2, 22, 18, 14, '#2e6e34'], [28, 20, 18, 16, '#1c4422'], [16, 10, 12, 8, '#4a8c44']]) r(c, x, y, w, h);
  });
  lienzo(escena, 'palma', 40, 78, (r) => {
    for (let y = 18; y < 78; y += 6) r(y % 12 ? '#8a6a44' : '#76593a', 18, y, 5, 6);
    for (const [x, y, w] of [[2, 14, 18], [20, 14, 18], [6, 8, 14], [20, 8, 14], [0, 20, 10], [30, 20, 10], [16, 4, 8]]) r('#2e7a36', x, y, w, 5);
  });
  lienzo(escena, 'gasolinera', 80, 52, (r) => {
    r('#d8dde2', 2, 8, 76, 10);
    r('#e0502a', 2, 14, 76, 4);
    r('#8a9098', 12, 18, 4, 34);
    r('#8a9098', 62, 18, 4, 34);
    for (const x of [26, 46]) {
      r('#e0502a', x, 32, 10, 20);
      r('#17121c', x + 2, 35, 6, 5);
    }
  });
  lienzo(escena, 'tienda', 58, 46, (r) => {
    r('#17121c', 1, 6, 56, 40);
    r('#c2705a', 3, 14, 52, 30);
    r('#f2d04a', 3, 6, 52, 8);
    for (let x = 3; x < 55; x += 10) r('#e0502a', x, 16, 5, 6);
    r('#2b3a48', 8, 26, 24, 14);
    r('#5a3a26', 38, 26, 12, 18);
  });
  lienzo(escena, 'conjunto', 56, 80, (r) => {
    r('#17121c', 1, 1, 54, 79);
    r('#d8c3a0', 3, 3, 50, 77);
    for (let y = 8; y < 68; y += 12) {
      for (let x = 8; x < 48; x += 14) r('#3f5a72', x, y, 9, 7);
      r('#a8855a', 3, y + 9, 50, 2);
    }
    r('#5a3a26', 22, 68, 12, 12);
  });
  // Un parque: pasto, árboles, un rodadero y una banca.
  lienzo(escena, 'parque', 90, 50, (r) => {
    r('#4f9a48', 0, 42, 90, 8);
    for (const x of [2, 66]) {
      r('#4a3020', x + 8, 24, 5, 20);
      r('#2e6e34', x, 8, 22, 18);
      r('#4a8c44', x + 4, 4, 12, 8);
    }
    r('#e0502a', 28, 18, 3, 26);
    r('#e0502a', 36, 18, 3, 26);
    for (let i = 0; i < 16; i++) r('#f2d04a', 38 + i, 20 + i, 5, 3);
    r('#8a5a30', 56, 34, 14, 3);
    r('#3a2a1a', 57, 37, 2, 7);
    r('#3a2a1a', 67, 37, 2, 7);
  });
  lienzo(escena, 'nada', 1, 1, () => {}); // lado vacío (ahí se dibuja la UAO, ver dibujarUAO)
  // Puente de carros. Sigue a los dos lados y baja en rampa hasta el suelo: por ahí se
  // entra y se sale. La parte del centro (200 px) es la que cruza sobre la calle.
  lienzo(escena, 'puente', 600, 92, (r) => {
    // Las rampas de los extremos, columna por columna.
    for (let i = 0; i < 120; i++) {
      const y = 20 + Math.round((72 * (120 - i)) / 120);
      for (const x of [i, 599 - i]) {
        r('#3a3d45', x, y, 1, Math.min(18, 92 - y));
        r('#8a8f9c', x, y, 1, 4);
        r('#c9ccd4', x, y - 6, 1, 1); // baranda
        if (i % 10 === 0) r('#c9ccd4', x, y - 6, 2, 6);
      }
    }
    for (const x of [130, 208, 378, 456]) {
      r('#4a4d55', x, 36, 14, 56);
      r('#62666f', x + 2, 36, 5, 56);
    }
    r('#3a3d45', 120, 20, 360, 18);
    r('#8a8f9c', 120, 20, 360, 4);
    r('#f2d04a', 120, 33, 360, 2);
    for (const [x, color] of [[134, '#e0b030'], [226, '#3566b8'], [286, '#c23b32'], [342, '#3f8f5a'], [428, '#7a4a9a']]) {
      r(color, x, 9, 30, 9);
      r(color, x + 6, 3, 17, 7);
      r('#2b4256', x + 9, 5, 11, 4);
      r('#101014', x + 3, 16, 6, 5);
      r('#101014', x + 21, 16, 6, 5);
    }
    for (let x = 120; x < 480; x += 10) r('#c9ccd4', x, 14, 2, 8); // la baranda
    r('#c9ccd4', 120, 14, 360, 1);
  });
  lienzo(escena, 'semaforo', 16, 60, (r) => {
    r('#26272c', 7, 24, 3, 36);
    r('#17181d', 2, 0, 12, 26);
    r('#ff3b2f', 5, 3, 6, 5);
    r('#5a4a1a', 5, 11, 6, 5);
    r('#1f4a2a', 5, 19, 6, 5);
  });
  // El volante.
  if (!escena.textures.exists('volante')) {
    const v = escena.textures.createCanvas('volante', 72, 72);
    const c = v.getContext();
    c.strokeStyle = '#0c0d10';
    c.lineWidth = 8;
    c.beginPath();
    c.arc(36, 36, 31, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#0c0d10';
    c.fillRect(6, 33, 60, 7);
    c.fillRect(33, 36, 7, 28);
    c.fillStyle = '#8a8f9c';
    c.fillRect(30, 30, 13, 13);
    v.refresh();
  }
  // Obstáculos.
  // Otros carros: por detrás (van en nuestro sentido) y de frente (vienen).
  const carroVia = (clave, color, deFrente, extra) => {
    lienzo(escena, clave, 48, 40, (r) => {
      r('#101014', 3, 30, 10, 9);
      r('#101014', 35, 30, 10, 9);
      r('#101014', 0, 16, 48, 18);
      r(color, 1, 17, 46, 15);
      r('#101014', 6, 5, 36, 13);
      r(color, 8, 6, 32, 12);
      r('#2b4256', 11, 8, 26, 9);
      r(deFrente ? '#fff3b0' : '#ff3b2f', 3, 20, 8, 5);
      r(deFrente ? '#fff3b0' : '#ff3b2f', 37, 20, 8, 5);
      r(deFrente ? '#1b1d22' : '#f2d04a', 17, 23, 14, 6);
      if (extra) extra(r);
    });
  };
  carroVia('auto-azul', '#3566b8', false);
  carroVia('auto-verde', '#3f8f5a', false);
  carroVia('auto-amarillo', '#e0b030', true);
  carroVia('auto-morado', '#7a4a9a', true);
  // Chocado: abollado, con el vidrio roto y humo.
  carroVia('carro-chocado', '#8a8f94', false, (r) => {
    r('#101014', 12, 8, 2, 9);
    r('#101014', 14, 12, 8, 2);
    r('#5a5f64', 26, 18, 14, 8);
    r('rgba(60,60,70,0.8)', 18, 0, 14, 7);
  });
  // Incendiado: dos dibujos para que las llamas se muevan.
  [0, 1].forEach((n) => {
    carroVia(`carro-fuego-${n}`, '#3a2420', false, (r) => {
      for (const [x, h] of [[6, 14], [15, 22], [24, 17], [33, 20]]) {
        const alto = h + (n ? -5 : 3) * (x % 2 ? 1 : -1);
        r('#ff6a1a', x, 22 - alto, 9, alto);
        r('#ffc43a', x + 2, 24 - alto / 2 - 3, 5, alto / 2);
      }
    });
  });
  lienzo(escena, 'barrera', 40, 22, (r) => {
    r('#222', 4, 14, 4, 8);
    r('#222', 32, 14, 4, 8);
    r('#f2f2f2', 0, 3, 40, 12);
    for (let x = 0; x < 40; x += 10) r('#e0502a', x, 3, 5, 12);
  });
  lienzo(escena, 'granada', 8, 9, (r) => {
    r('#2f4a2a', 1, 2, 6, 7);
    r('#c9c9c9', 3, 0, 3, 2);
  });
}

export default class EscenaNivel3 extends Phaser.Scene {
  constructor() {
    super('Nivel3');
  }

  preload() {
    for (const n of ['mariana', 'camilo']) {
      this.load.spritesheet(`${n}_poses`, `assets/personajes/${n}_poses.png`, { frameWidth: 32, frameHeight: 32 });
      this.load.spritesheet(n, `assets/personajes/${n}_caminar.png`, { frameWidth: 32, frameHeight: 32 });
    }
    this.load.image('torre1', 'assets/niveles/torre1.webp'); // el parqueadero de la Torre 1 (llegada)
    this.load.spritesheet('zombi', 'assets/personajes/zombi.png', { frameWidth: 34, frameHeight: 38 });
    for (const v of ['zombi_chica', 'zombi_balde']) {
      this.load.spritesheet(v, `assets/personajes/${v}.png`, { frameWidth: 34, frameHeight: 42 });
    }
    for (const v of ZOMBIS_DE_MARIANA) {
      this.load.spritesheet(v, `assets/personajes/${v}.png`, { frameWidth: 44, frameHeight: 44 });
    }
  }

  create(datos) {
    crearDibujos(this);
    for (const v of ['zombi', 'zombi_chica', 'zombi_balde', ...ZOMBIS_DE_MARIANA]) {
      if (!this.anims.exists('calle-' + v)) {
        this.anims.create({ key: 'calle-' + v, frames: this.anims.generateFrameNumbers(v, { start: 1, end: 4 }), frameRate: 6, repeat: -1 });
      }
    }
    this.cameras.main.setOrigin(0, 0).setZoom(ZOOM).fadeIn(600, 0, 0, 0);
    this.salud = 100;
    this.recorrido = datos.recorrido ?? 0;
    this.atropellados = datos.atropellados ?? 0;
    this.granadas = 3;
    this.luces = false;
    this.balas = BALAS;
    this.cola = []; // lo que falta por decir mientras manejan
    this.momentoDicho = false;
    this.conductor = (!MARIANA && this.registry.get('conductor')) || 'mariana';
    this.puentes = [0.27, 0.74].map((f) => f * META);
    this.proximoSemaforo = 90;
    this.proximoGigante = 220;
    this.proximaBala = 0;
    this.input.mouse.disableContextMenu(); // que el clic derecho no abra el menú
    // La mira: un círculo con cruz que sigue el mouse.
    this.mira = this.add.graphics().setDepth(640).setVisible(false);
    this.mira.lineStyle(3, 0x17121c, 0.8).strokeCircle(0, 0, 7);
    this.mira.lineStyle(1.5, 0xff5544).strokeCircle(0, 0, 7);
    this.mira.lineBetween(-11, 0, -4, 0).lineBetween(4, 0, 11, 0).lineBetween(0, -11, 0, -4).lineBetween(0, 4, 0, 11);
    this.mira.fillStyle(0xffffff).fillRect(-1, -1, 2, 2);
    this.events.once('shutdown', () => this.input.setDefaultCursor('default'));
    this.lado = 0; // posición del carro: -0.75 (izquierda) a 0.75 (derecha)
    this.cosas = [];
    this.espera = { granada: 0, pito: 0 };
    this.acabado = false;

    // Cielo en franjas (cambia de color al avanzar) y la ciudad chiquita al fondo.
    this.cielo = this.add.graphics().setDepth(0);
    this.ciudad = this.add.image(0, HORIZONTE, 'ciudad').setOrigin(0, 1).setDepth(1);
    this.suelo = this.add.graphics().setDepth(2);
    this.muro = this.add.graphics(); // la fachada de la UAO
    // La oscuridad de la noche y el chorro de luz de las farolas del carro.
    this.noche = this.add.rectangle(0, 0, ANCHO, ALTO, 0x060818, 1).setOrigin(0).setDepth(300);
    this.farolas = this.add.graphics().setDepth(301).setVisible(false);
    this.farolas.fillStyle(0xfff2b0, 0.2).fillTriangle(-38, 162, -10, 92, 10, 92).fillTriangle(-38, 162, 10, 92, 38, 162);

    this.crearCabina();
    this.crearHUD();

    // Cosas a los dos lados, repartidas a lo largo de la calle según el tramo.
    for (let z = 10; z < LEJOS; z += 9) {
      for (const lado of [-1, 1]) {
        this.crearCosa('lado', texturaLado(this.recorrido + z, lado), lado * 2.1, z);
      }
      if (z % 2) this.crearCosa('poste', 'poste', z % 4 > 1 ? 1.2 : -1.2, z + 4);
    }

    const K = Phaser.Input.Keyboard.KeyCodes;
    this.teclas = this.input.keyboard.addKeys({ A: K.A, D: K.D, LEFT: K.LEFT, RIGHT: K.RIGHT, ENTER: K.ENTER, SPACE: K.SPACE, C: K.C, ONE: K.ONE, TWO: K.TWO, THREE: K.THREE });

    this.frase = -1;
    this.globo = null;
    this.manejando = false;
    this.reintento = !!datos.sinCharla;
    this.sentar();
    this.configurando = false;
    this.meta = META;
    this.desde = this.time.now;
    if (DEMO) this.letras(62, 31, 'DEMOSTRACIÓN', 7, '#ffd54a').setDepth(650).setBackgroundColor('#000000aa').setPadding(3, 1, 3, 1);
    this.botonConfig = this.letras(ANCHO - 36, 31, 'C: CONFIG', 7, '#ffffff')
      .setDepth(650)
      .setBackgroundColor('#2a3546')
      .setPadding(3, 1, 3, 1)
      .setInteractive({ useHandCursor: true });
    this.botonConfig.on('pointerdown', () => (this.configurando ? this.cerrarConfig() : this.abrirConfig()));
    if (this.reintento) this.arrancar();
    else this.siguienteFrase();
    this.dibujar();
  }

  // Nuestro carro: una camioneta blanca destapada, vista desde atrás. Sin techo ni
  // parales, para que no tape la calle. Todo va en un "contenedor" que se mueve entero.
  crearCabina() {
    const g = this.add.graphics();
    const poli = (color, puntos) => g.fillStyle(color).fillPoints(puntos.map(([x, y]) => ({ x, y })), true);
    const caja = (color, x, y, w, h, radio = 4) => g.fillStyle(color).fillRoundedRect(x, y, w, h, radio);
    // Llantas.
    caja(0x0b0c0f, -74, 193, 20, 30);
    caja(0x0b0c0f, 54, 193, 20, 30);
    // Capó (hacia adelante) con sus dos luces.
    poli(0x101216, [[-42, 160], [42, 160], [61, 178], [-61, 178]]);
    poli(0xf0f3f7, [[-39, 162], [39, 162], [56, 177], [-56, 177]]);
    g.fillStyle(0xc3cbd4).fillRect(-18, 164, 2, 12).fillRect(16, 164, 2, 12);
    g.fillStyle(0xfff3b0).fillRect(-39, 161, 9, 3).fillRect(30, 161, 9, 3);
    // Interior: puertas, tablero y piso.
    caja(0x101216, -68, 172, 136, 46, 8);
    caja(0xf0f3f7, -66, 174, 132, 42, 7);
    caja(0x23252e, -59, 177, 118, 40, 5);
    g.fillStyle(0x454957).fillRect(-57, 178, 114, 2);

    // El volante, frente a Mariana.
    this.volante = this.add.image(-37, 180, 'volante').setScale(0.85);

    // La pantalla del tablero con los tres botones.
    const piezas = [g, this.volante, this.add.rectangle(0, 184, 38, 41, 0x0c0d10).setStrokeStyle(1, 0x8a8f9c)];
    this.botones = {};
    BOTONES.forEach((b, i) => {
      const y = 171 + i * 13;
      const fondo = this.add.rectangle(0, y, 34, 12, 0x1c2633).setInteractive({ useHandCursor: true });
      fondo.on('pointerdown', () => this.pulsar(b.id));
      const nombre = this.letras(0, y - 2.5, `${b.numero} ${b.nombre}`, 5, '#ffffff');
      const estado = this.letras(0, y + 3, '', 4.5, '#46d27a');
      piezas.push(fondo, nombre, estado);
      this.botones[b.id] = { fondo, estado };
    });

    // Las dos cabezas, pegaditas.
    this.quien = {};
    for (const [nombre, x] of [['mariana', -37], ['camilo', 37]]) {
      this.quien[nombre] = this.add.sprite(x, 224, `${nombre}_poses`, 1).setOrigin(0.5, 1).setScale(2.1);
      piezas.push(this.quien[nombre]);
    }

    // La parte de atrás: bomper, luces rojas y placa. Con eso se nota que es un carro.
    const cola = this.add.graphics();
    cola.fillStyle(0x101216).fillRoundedRect(-69, 204, 138, 21, 6);
    cola.fillStyle(0xf0f3f7).fillRoundedRect(-67, 206, 134, 17, 5);
    cola.fillStyle(0xc3cbd4).fillRect(-67, 217, 134, 6);
    cola.fillStyle(0xd8261c).fillRect(-63, 208, 14, 8).fillRect(49, 208, 14, 8);
    cola.fillStyle(0xf2d04a).fillRect(-17, 209, 34, 10);
    this.golpes = this.add.graphics(); // las abolladuras
    piezas.push(cola, this.letras(0, 214, 'UWU 067', 6, '#101216'), this.golpes);

    this.carro = this.add.container(ANCHO / 2, 0, piezas).setDepth(400);
  }

  // Abolladuras, humo y fuego según cuánto daño tenga el carro.
  mostrarDano(tiempo) {
    const g = this.golpes;
    g.clear().lineStyle(1, 0x3a3d48);
    const marcas = Math.floor((100 - this.salud) / 8);
    const sitios = [[-44, 210], [28, 211], [-52, 182], [40, 166], [-28, 168], [52, 196], [-60, 198], [22, 215], [-38, 219], [8, 167], [58, 214], [-14, 172]];
    for (const [x, y] of sitios.slice(0, marcas)) g.lineBetween(x, y, x + 6, y + 4).lineBetween(x + 6, y + 4, x + 3, y + 8).lineBetween(x + 6, y + 4, x + 11, y + 2);
    if (this.salud > 55 || tiempo < (this.proximoHumo || 0)) return;
    this.proximoHumo = tiempo + (this.salud > 25 ? 170 : 80);
    const fuego = this.salud <= 25 && Math.random() < 0.5;
    const humo = this.add.circle(this.carro.x + Phaser.Math.Between(-30, 30), 164, fuego ? 4 : 5, fuego ? 0xff7a1f : 0x55565e, 0.85).setDepth(399);
    this.tweens.add({ targets: humo, y: 125, scale: 2.2, alpha: 0, duration: 700, onComplete: () => humo.destroy() });
  }

  letras(x, y, texto, tam, color) {
    return this.add.text(x, y, texto, { fontFamily: 'monospace', fontSize: `${tam}px`, color, resolution: ZOOM, align: 'center' }).setOrigin(0.5);
  }

  crearHUD() {
    this.hud = this.letras(36, 19, '', 8, '#ffffff').setOrigin(0, 0.5).setDepth(500);
    this.add.rectangle(ANCHO - 136, 15, 102, 8, 0x000000).setOrigin(0).setDepth(500);
    this.barra = this.add.rectangle(ANCHO - 135, 16, 100, 6, 0x66dd55).setOrigin(0).setDepth(501);
    this.letras(ANCHO - 152, 19, 'CARRO', 7, '#ffffff').setDepth(500);
    this.avance = this.letras(ANCHO / 2, 31, '', 7, '#ffd54a').setDepth(500).setBackgroundColor('#000000aa').setPadding(3, 1, 3, 1);
  }

  // --- Antes de arrancar: quién maneja, instrucciones y la frase de salida -------------
  // El conductor va a la izquierda (donde está el volante) y el otro a la derecha.
  sentar() {
    for (const [nombre, persona] of Object.entries(this.quien)) persona.x = nombre === this.conductor ? -37 : 37;
  }

  get artillero() {
    return this.conductor === 'mariana' ? 'camilo' : 'mariana';
  }

  panel(titulo, lineas, pie) {
    if (this.tablero) this.tablero.destroy();
    const piezas = [
      this.add.rectangle(ANCHO / 2, 98, 344, 140, 0x0c0d14, 0.94).setStrokeStyle(2, 0xffd54a),
      this.letras(ANCHO / 2, 42, titulo, 12, '#ffd54a'),
      ...lineas.map(([texto, color], i) => this.letras(ANCHO / 2, 62 + i * 15, texto, 8, color || '#ffffff')),
      this.letras(ANCHO / 2, 157, pie, 7, '#46d27a'),
    ];
    this.tablero = this.add.container(0, 0, piezas).setDepth(600);
  }

  // El cuadro de configuración pausa todo mientras está abierto.
  abrirConfig() {
    if (this.fase === 'llegada' || this.acabado) return;
    this.configurando = true;
    this.mira.setVisible(false);
    this.input.setDefaultCursor('default');
    this.time.paused = true;
    this.tweens.pauseAll();
    if (this.globo) this.globo.setVisible(false);
    this.mostrarPapeles();
  }

  cerrarConfig() {
    this.configurando = false;
    this.time.paused = false;
    this.tweens.resumeAll();
    this.registry.set('conductor', this.conductor);
    this.tablero.destroy();
    this.tablero = null;
    if (this.globo) this.globo.setVisible(true);
    this.desde = this.time.now;
    if (this.fase === 'instrucciones') this.mostrarInstrucciones();
  }

  mostrarPapeles() {
    const nombre = (n) => (n === 'camilo' ? 'Camilo' : 'Mariana');
    this.panel(
      '¿QUIÉN MANEJA?',
      [
        [`◄  ${nombre(this.conductor)} maneja  ►`, '#ffd54a'],
        [`${nombre(this.artillero)} dispara`, '#7fd1ff'],
        [''],
        [`${nombre(this.conductor)}: manejar con ${EN_LINEA.activo ? 'flechas ← →' : CONTROLES[this.conductor].manejar}`],
        [`${nombre(this.artillero)}: apunta con el mouse y deja presionado el clic derecho`],
      ],
      'Flechas o A / D: cambiar  ·  Enter: listo'
    );
  }

  mostrarInstrucciones() {
    this.fase = 'instrucciones';
    this.panel(
      'OBJETIVO: LLEGAR DONDE CAMILO',
      [
        ['Lleguen con el carro entero: si se daña, pierden.'],
        ['Zombis pequeños: se atropellan, pero abollan el carro.', '#a6e08a'],
        ['Zombis GIGANTES: no los atropellen. ¡Dispárenles!', '#ff8a7a'],
        ['Si chocan contra un CARRO, pierden de una.', '#ffd54a'],
        ['1 granada  ·  2 pito  ·  3 luces'],
        [`Manejar: ${EN_LINEA.activo ? 'flechas ← →' : CONTROLES[this.conductor].manejar}  ·  Disparar: mouse + clic derecho`, '#7fd1ff'],
      ],
      'Enter: seguir'
    );
  }

  // La charla de antes de salir: una frase por Enter; al terminar salen las instrucciones.
  siguienteFrase() {
    this.fase = 'charla';
    this.frase++;
    this.desde = this.time.now;
    if (this.avisoEnter) this.avisoEnter.destroy();
    if (this.frase >= CHARLA_CARRO.length) {
      this.callar();
      this.mostrarInstrucciones();
      return;
    }
    const [nombre, texto] = CHARLA_CARRO[this.frase];
    this.hablar(nombre, texto);
    const quien = nombre === 'mariana' ? 'Mariana' : 'Camilo';
    this.avisoEnter = this.letras(ANCHO / 2, 48, `${quien}: pulsa Enter ↵`, 8, '#ffd54a').setDepth(650).setBackgroundColor('#000000aa').setPadding(3, 1, 3, 1);
  }

  // Un globo sobre la cabeza de quien habla (va con el carro).
  hablar(nombre, texto) {
    if (this.globo) this.globo.destroy();
    this.hablante = this.quien[nombre];
    sonar('voz');
    this.globo = globoPixel(this, texto).setPosition(Math.min(GLOBO_MAX, this.carro.x + this.hablante.x), 150).setScale(0).setDepth(620);
    this.tweens.add({ targets: this.globo, scale: ESCALA_GLOBO, duration: 220, ease: 'Back.easeOut' });
  }

  callar() {
    if (this.globo) this.globo.destroy();
    this.globo = null;
  }

  // Las frases que van diciendo mientras manejan, una tras otra.
  revisarCola() {
    if (this.globo) this.globo.x = Math.min(GLOBO_MAX, this.carro.x + this.hablante.x);
    if (this.time.now < (this.finFrase || 0)) return;
    this.callar();
    if (!this.cola.length) return;
    this.hablar(...this.cola.shift());
    this.finFrase = this.time.now + 3400;
  }

  arrancar() {
    this.callar();
    if (this.tablero) this.tablero.destroy();
    this.tablero = null;
    this.fase = 'manejando';
    this.manejando = true;
    sonar('motorEnciende');
    this.aviso('¡A salir de aquí!', 2000);
    this.proximaOleada = this.time.now + 1500;
  }

  aviso(texto, ms = 1800) {
    if (this.cartel) this.cartel.destroy();
    this.cartel = this.letras(ANCHO / 2, 46, texto, 9, '#ffffff').setDepth(500).setBackgroundColor('#000000aa').setPadding(5, 3, 5, 3);
    const este = this.cartel;
    this.time.delayedCall(ms, () => este.destroy());
  }

  // --- Cosas de la calle ----------------------------------------------------------------
  crearCosa(tipo, clave, u, z) {
    const s = this.add.sprite(0, 0, clave).setOrigin(0.5, 1).setVisible(false);
    if (tipo === 'zombi') s.play('calle-' + clave);
    const cosa = { tipo, s, u, z, huye: 0 };
    this.cosas.push(cosa);
    return cosa;
  }

  oleada() {
    const carriles = Phaser.Utils.Array.Shuffle([-0.66, 0, 0.66]);
    const azar = Math.random();
    let ocupado = null;
    if (azar < 0.25) {
      // Carro abandonado, chocado, en llamas o una barrera.
      ocupado = carriles[0];
      this.crearCosa('obstaculo', Phaser.Math.RND.pick(['carro-chocado', 'carro-fuego-0', 'barrera']), ocupado, LEJOS);
    } else if (azar < 0.7) {
      // Carros andando: por la derecha van como nosotros; por la izquierda vienen de frente.
      const vienen = Math.random() < 0.5;
      ocupado = vienen ? -0.66 : 0.66;
      const auto = this.crearCosa('obstaculo', Phaser.Math.RND.pick(vienen ? ['auto-amarillo', 'auto-morado'] : ['auto-azul', 'auto-verde']), ocupado, LEJOS);
      auto.propia = vienen ? 14 : -11; // velocidad de ese carro (se suma a la nuestra)
    }
    // Zombis caminando, en los carriles que quedan libres.
    if (ocupado === null || Math.random() < 0.7) {
      const libres = carriles.filter((c) => c !== ocupado);
      const cuantos = Phaser.Math.Between(2, 5);
      for (let i = 0; i < cuantos; i++) {
        this.crearCosa('zombi', Phaser.Math.RND.pick(['zombi', 'zombi_chica', 'zombi_balde', ...ZOMBIS_DE_MARIANA]), libres[i % libres.length] + Phaser.Math.FloatBetween(-0.15, 0.15), LEJOS - i * 3);
      }
    }
  }

  crearGigante() {
    const clave = Phaser.Math.RND.pick(['zombi', 'zombi_balde']);
    const g = this.crearCosa('zombi', clave, Phaser.Math.RND.pick([-0.33, 0.33]), LEJOS - 20); // entre dos carriles
    g.tipo = 'gigante';
    g.salud = 15; // cae con una ráfaga de 15 balas (poco más de un segundo disparando)
    g.barra = this.add.rectangle(0, 0, 32, 3, 0xff4433).setVisible(false);
    g.propia = -13; // camina despacio: da tiempo de dispararle
    sonar('gigante');
    this.aviso('¡ZOMBI GIGANTE!\n¡Dispárenle!', 1600);
  }

  // Una bala o una granada le quita vida a un zombi.
  herir(cosa, dano) {
    cosa.salud = (cosa.salud ?? 1) - dano;
    cosa.destello = this.time.now + 60;
    if (cosa.salud <= 0) this.matarZombi(cosa);
    else {
      sonar('golpe', 150);
      sonar('quejido', 220);
    }
  }

  // La ametralladora apunta sola: primero a los gigantes y luego al zombi más cercano.
  disparar(tiempo) {
    if (tiempo < this.proximaBala) return;
    this.proximaBala = tiempo + 80; // muchas balas seguidas
    if (this.balas < 1) {
      sonar('vacio', 300);
      return;
    }
    this.balas--;
    sonar('disparo', 60);
    const x = this.carro.x + this.quien[this.artillero].x;
    const fin = { x: this.mira.x, y: this.mira.y };
    // Le pega al zombi que esté debajo de la mira (si hay varios, al más cercano).
    const margen = 6;
    const blanco = this.cosas
      .filter((c) => (c.tipo === 'zombi' || c.tipo === 'gigante') && c.s.visible && c.z > CHOQUE)
      .sort((a, b) => a.z - b.z)
      .find((c) => Phaser.Geom.Rectangle.Inflate(c.s.getBounds(), margen, margen).contains(fin.x, fin.y));
    const bala = this.add.line(0, 0, x, 165, fin.x + Phaser.Math.Between(-4, 4), fin.y + Phaser.Math.Between(-4, 4), 0xffe070).setOrigin(0).setDepth(410);
    const fogonazo = this.add.circle(x, 163, 4, 0xffb52e).setDepth(411);
    this.time.delayedCall(50, () => {
      bala.destroy();
      fogonazo.destroy();
    });
    if (blanco) this.herir(blanco, 1);
  }

  // Mueve la mira y dice si se está disparando.
  apuntar(auto) {
    this.mira.setVisible(true);
    this.input.setDefaultCursor('none');
    if (auto) {
      // En la demostración la mira va sola al zombi más peligroso.
      const cerca = (tipo, hasta) => this.cosas.filter((c) => c.tipo === tipo && c.z > CHOQUE && c.z < hasta).sort((a, b) => a.z - b.z)[0];
      const blanco = cerca('gigante', 100) || cerca('zombi', 60);
      if (blanco) this.mira.setPosition(blanco.s.x, blanco.s.y - blanco.s.displayHeight * 0.5);
      return auto.fuego && !!blanco;
    }
    const raton = this.input.activePointer;
    const punto = raton.positionToCamera(this.cameras.main);
    this.mira.setPosition(punto.x, punto.y);
    return raton.rightButtonDown();
  }

  quitar(cosa) {
    if (cosa.barra) cosa.barra.destroy();
    cosa.s.destroy();
    this.cosas.splice(this.cosas.indexOf(cosa), 1);
  }

  // Un zombi sale volando (por el carro o por una granada).
  matarZombi(cosa) {
    const { x, y, scale } = cosa.s;
    const clave = cosa.s.texture.key;
    this.quitar(cosa);
    this.atropellados++;
    const volador = this.add.sprite(x, y, clave, 4).setOrigin(0.5, 1).setScale(scale).setDepth(290);
    this.tweens.add({ targets: volador, x: x + (x < ANCHO / 2 ? -110 : 110), y: y - 70, angle: x < ANCHO / 2 ? -240 : 240, alpha: 0, duration: 600, onComplete: () => volador.destroy() });
    for (let i = 0; i < 8; i++) {
      const gota = this.add.rectangle(x, y - 15, 3, 3, 0x8a1d24).setDepth(291);
      this.tweens.add({ targets: gota, x: x + Phaser.Math.Between(-40, 40), y: y - Phaser.Math.Between(0, 50), alpha: 0, duration: 450, onComplete: () => gota.destroy() });
    }
  }

  // --- Botones ----------------------------------------------------------------------------
  pulsar(id) {
    if (!this.manejando || this.acabado) return;
    const boton = this.botones[id];
    boton.fondo.setFillStyle(0x4a6078);
    this.time.delayedCall(120, () => boton.fondo.setFillStyle(0x1c2633));

    if (id === 'luces') {
      this.luces = !this.luces;
      this.farolas.setVisible(this.luces);
      sonar('interruptor');
      return;
    }
    if (this.time.now < this.espera[id] || (id === 'granada' && this.granadas <= 0)) {
      sonar('vacio');
      return;
    }
    if (id === 'pito') {
      // Los zombis que van adelante se asustan y se corren hacia el andén.
      this.espera.pito = this.time.now + 5000;
      sonar('bocina');
      for (const c of this.cosas) if (c.tipo === 'zombi' && c.z < 60) c.huye = c.u < this.lado ? -1 : 1;
      this.tweens.add({ targets: this.cameras.main, zoom: ZOOM * 1.01, duration: 60, yoyo: true, repeat: 3 });
      return;
    }
    // Granada: vuela lejos, cae en la calle y explota allá, sin sacudir el carro.
    this.espera.granada = this.time.now + 1500;
    this.granadas--;
    sonar('lanzar');
    const u = this.lado; // cae derecho, delante del carro
    const enPantalla = (z) => {
      const y = yDe(z);
      const w = anchoDe(y);
      return { x: ANCHO / 2 + (u - this.lado * CAMARA_SIGUE) * w, y, w };
    };
    const desde = { x: this.carro.x + this.quien[this.artillero].x, y: 160 };
    const bomba = this.add.image(desde.x, desde.y, 'granada').setDepth(295);
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 800,
      onUpdate: (tween) => {
        const k = tween.getValue();
        const fin = enPantalla(ZONA_GRANADA);
        // Línea recta hasta el punto de caída, más un arco por el aire.
        bomba.setPosition(desde.x + (fin.x - desde.x) * k, desde.y + (fin.y - desde.y) * k - Math.sin(Math.PI * k) * 60);
        bomba.setScale(3 - 2 * k).setAngle(540 * k);
      },
      onComplete: () => {
        bomba.destroy();
        this.explotar(enPantalla);
      },
    });
  }

  explotar(enPantalla) {
    sonar('explosion');
    // Bola de fuego, onda, chispas y humo: todo "pegado" a ese punto de la calle,
    // así que se va acercando a medida que el carro avanza.
    const piezas = this.add.graphics().setDepth(296);
    const chispas = Array.from({ length: 16 }, () => ({ a: Phaser.Math.FloatBetween(Math.PI, Math.PI * 2), v: Phaser.Math.FloatBetween(0.6, 1.3) }));
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 900,
      onUpdate: (tween) => {
        const k = tween.getValue();
        const { x, y, w } = enPantalla(ZONA_GRANADA - VELOCIDAD * 0.9 * k);
        const r = w * (0.25 + 0.55 * Math.min(1, k * 2.5));
        const vida = 1 - k;
        piezas.clear();
        piezas.fillStyle(0x17121c, 0.6).fillEllipse(x, y, w * 1.3, w * 0.25); // la marca en el piso
        piezas.lineStyle(2, 0xfff3b0, vida).strokeEllipse(x, y, w * 3 * k, w * 0.8 * k); // la onda
        piezas.fillStyle(0x4a4650, 0.7 * vida).fillCircle(x - r * 0.5, y - r - 20 * k, r * 0.7).fillCircle(x + r * 0.5, y - r * 1.3 - 26 * k, r * 0.6);
        piezas.fillStyle(0xff5a1a, vida).fillCircle(x, y - r * 0.6, r);
        piezas.fillStyle(0xffb52e, vida).fillCircle(x, y - r * 0.6, r * 0.66);
        piezas.fillStyle(0xfff3b0, vida).fillCircle(x, y - r * 0.6, r * 0.33);
        for (const c of chispas) {
          const d = w * 1.6 * c.v * k;
          piezas.fillStyle(0xffd54a, vida).fillRect(x + Math.cos(c.a) * d, y + Math.sin(c.a) * d + 40 * k * k, 2, 2);
        }
      },
      onComplete: () => piezas.destroy(),
    });
    // Elimina todo lo que esté cerca de donde explotó.
    for (const c of [...this.cosas]) {
      if (Math.abs(c.z - ZONA_GRANADA) > 22 || Math.abs(c.u) > 1) continue;
      if (c.tipo === 'zombi') this.matarZombi(c);
      else if (c.tipo === 'gigante') this.herir(c, 8);
      else if (c.tipo === 'obstaculo') this.quitar(c);
    }
  }

  chocar(dano) {
    sonar('choque');
    this.cameras.main.shake(350, 0.018);
    this.cameras.main.flash(200, 180, 30, 30);
    this.danar(dano);
  }

  // El carro pierde resistencia. Si llega a cero, se pierde una vida y el nivel reinicia.
  danar(cuanto) {
    if (MARIANA) return;
    this.salud = Math.max(0, this.salud - cuanto);
    if (this.salud > 0 || this.acabado) return;
    this.acabado = true;
    sonar('explosion');
    sonar('caida');
    const fuego = this.add.circle(this.carro.x, 185, 12, 0xff8a2a).setDepth(450);
    this.tweens.add({ targets: fuego, radius: 90, alpha: 0, duration: 900, onComplete: () => fuego.destroy() });
    this.aviso('¡El carro se dañó!\nVuelven a empezar el nivel', 2600);
    this.dibujar();
    this.time.delayedCall(2700, () => this.scene.restart({ sinCharla: true }));
  }

  // Voltean a la derecha y entran al condominio de Camilo (edificio blanco).
  llegar() {
    this.acabado = true;
    this.fase = 'llegada';
    this.mira.setVisible(false);
    this.input.setDefaultCursor('default');
    this.botonConfig.setVisible(false);
    this.manejando = false;
    this.callar();
    const c = this.cameras.main;
    c.fadeOut(600, 0, 0, 0);
    c.once('camerafadeoutcomplete', () => {
      if (this.cartel) this.cartel.destroy();
      this.condominio();
      c.fadeIn(600, 0, 0, 0);
      this.entrar();
    });
  }

  condominio() {
    const g = this.add.graphics().setDepth(550);
    const poli = (color, puntos) => g.fillStyle(color).fillPoints(puntos.map(([x, y]) => ({ x, y })), true);
    CIELO_NOCHE.forEach((color, i) => g.fillStyle(color).fillRect(0, i * 22, ANCHO, 22));
    g.fillStyle(0x2f4a30).fillRect(0, 132, ANCHO, 93);
    // El edificio blanco.
    g.fillStyle(0x17121c).fillRect(212, 26, 164, 112);
    g.fillStyle(0xf2f0ea).fillRect(214, 28, 160, 110);
    g.fillStyle(0xc9c6bd).fillRect(214, 28, 160, 6);
    for (let y = 42; y < 122; y += 20) {
      for (let x = 224; x < 360; x += 28) g.fillStyle((x + y) % 3 ? 0x2b3a48 : 0xf5c563).fillRect(x, y, 16, 12);
    }
    // Calle y entrada.
    g.fillStyle(0x34323a).fillRect(0, 176, ANCHO, 49);
    for (let x = 6; x < ANCHO; x += 34) g.fillStyle(0xf2d04a).fillRect(x, 203, 18, 2);
    poli(0x4a4850, [[268, 140], [320, 140], [344, 176], [236, 176]]);
    // El muro con rejas y las puertas abiertas.
    for (const [x0, x1] of [[0, 262], [326, 400]]) {
      g.fillStyle(0xdcd9d0).fillRect(x0, 138, x1 - x0, 12);
      for (let x = x0 + 3; x < x1; x += 8) g.fillStyle(0x0d0d10).fillRect(x, 120, 2, 20);
      g.fillStyle(0x0d0d10).fillRect(x0, 123, x1 - x0, 2);
    }
    for (const [x, dir] of [[262, -1], [326, 1]]) {
      g.lineStyle(2, 0x0d0d10);
      for (let i = 0; i <= 5; i++) g.lineBetween(x + dir * i * 3, 122 + i * 4, x + dir * i * 3, 150 + i * 5);
      g.lineBetween(x, 124, x + dir * 15, 144).lineBetween(x, 146, x + dir * 15, 172);
    }
    this.letras(294, 15, 'BOCHALEMA', 20, '#ffffff').setDepth(551);
    this.porteria(g, poli);
  }

  // La caseta de la portería, al lado de la entrada, como quedó después del ataque.
  porteria(g, poli) {
    // La caseta y su techo, con un pedazo arrancado.
    g.fillStyle(0x17121c).fillRect(184, 98, 66, 56);
    g.fillStyle(0xd8d2c2).fillRect(186, 100, 62, 52);
    g.fillStyle(0x8a3826).fillRect(186, 138, 62, 14);
    poli(0x5e2a1e, [[178, 100], [180, 90], [236, 90], [240, 95], [247, 93], [256, 100]]);
    // Ventana rota: oscura, con picos de vidrio y grietas.
    g.fillStyle(0x17121c).fillRect(192, 108, 30, 24);
    poli(0x7fb0c8, [[192, 108], [203, 108], [196, 115], [199, 119], [192, 122]]);
    poli(0x7fb0c8, [[222, 132], [210, 132], [215, 125], [217, 129], [222, 118]]);
    g.lineStyle(1, 0xdff4ff).lineBetween(206, 119, 195, 130).lineBetween(206, 119, 219, 110).lineBetween(206, 119, 210, 131);
    // La puerta caída hacia un lado.
    g.fillStyle(0x17121c).fillRect(228, 114, 16, 38);
    poli(0x6b4a2e, [[234, 116], [247, 120], [240, 154], [227, 150]]);
    // Grietas, hollín y manchas de sangre.
    g.lineStyle(1, 0x3a3038).lineBetween(224, 100, 228, 108).lineBetween(228, 108, 224, 114).lineBetween(186, 136, 194, 140).lineBetween(194, 140, 192, 150);
    g.fillStyle(0x2a2228, 0.6).fillCircle(240, 104, 6).fillCircle(234, 101, 4);
    g.fillStyle(0x8a1d24);
    for (const [x, y, r] of [[213, 141, 4], [218, 146, 2], [209, 146, 1.5], [233, 160, 4], [226, 164, 2]]) g.fillCircle(x, y, r);
    g.fillRect(212, 143, 2, 8);
    // La talanquera partida y vidrios en el piso.
    g.fillStyle(0x17121c).fillRect(252, 134, 6, 22);
    g.fillStyle(0xf2d04a).fillRect(253, 135, 4, 20);
    for (let i = 0; i < 7; i++) g.fillStyle(i % 2 ? 0xf2f0ea : 0xc0392b).fillRect(196 + i * 8, 160 + i, 8, 4);
    for (const [x, y] of [[190, 156], [199, 158], [215, 155], [222, 157], [206, 169]]) g.fillStyle(0xdff4ff).fillRect(x, y, 2, 1);
    // El letrero torcido.
    this.letras(216, 95, 'PORTERÍA', 7, '#ffffff').setDepth(552).setAngle(-6).setBackgroundColor('#2a3546').setPadding(2, 0, 2, 0);
    // Fuego pequeño y humo que sale del techo.
    const llama = this.add.circle(241, 93, 4, 0xff7a1f).setDepth(552);
    this.tweens.add({ targets: llama, scale: 1.5, alpha: 0.6, duration: 140, yoyo: true, repeat: -1 });
    for (let i = 0; i < 4; i++) {
      const humo = this.add.circle(240, 90, 4, 0x55565e, 0.8).setDepth(551);
      this.tweens.add({ targets: humo, x: 228, y: 52, scale: 2.5, alpha: 0, duration: 1800, delay: i * 450, repeat: -1 });
    }
  }

  // El carro llega por la calle, voltea a la derecha y entra.
  entrar() {
    this.carro.setDepth(560);
    this.farolas.setVisible(false);
    const paso = { x: 70, abajo: 222, escala: 0.8 };
    const poner = () => this.carro.setScale(paso.escala).setPosition(paso.x, paso.abajo - 225 * paso.escala);
    poner();
    const mover = (despues, destino, ms) => this.time.delayedCall(despues, () => this.tweens.add({ targets: paso, ...destino, duration: ms, ease: 'Sine.easeInOut', onUpdate: poner }));
    const globo = (despues, nombre, texto) => this.time.delayedCall(despues, () => {
      this.hablar(nombre, texto);
      this.globo.setPosition(Math.min(GLOBO_MAX, this.carro.x + this.hablante.x * paso.escala), paso.abajo - 70 * paso.escala);
    });
    mover(200, { x: 290 }, 1800);
    globo(2200, 'camilo', 'Aquí es, el edificio blanco. ¡Las puertas están abiertas!');
    globo(5400, 'mariana', 'Entremos de una.');
    this.time.delayedCall(7200, () => {
      this.callar();
      sonar('motorEnciende');
    });
    mover(7300, { x: 294, abajo: 142, escala: 0.28 }, 1800);
    this.time.delayedCall(9500, () => {
      const c = this.cameras.main;
      c.fadeOut(600, 0, 0, 0);
      c.once('camerafadeoutcomplete', () => {
        this.parqueadero();
        c.fadeIn(600, 0, 0, 0);
      });
    });
  }

  // Final: parquean la camioneta golpeada, se bajan y caminan hasta la puerta de la Torre 1.
  parqueadero() {
    this.callar();
    this.textures.get('torre1').setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.add.image(0, 0, 'torre1').setOrigin(0).setDisplaySize(ANCHO, ALTO).setDepth(600);
    this.camionetaGolpeada();

    const bajarse = (nombre, espera, x, y) => {
      const clave = 'n3-camina-' + nombre;
      if (!this.anims.exists(clave)) {
        this.anims.create({ key: clave, frames: this.anims.generateFrameNumbers(nombre, { start: 0, end: 3 }), frameRate: 8, repeat: -1 });
      }
      const p = this.add.sprite(x, y, nombre, 0).setOrigin(0.5, 30 / 32).setScale(1.4).setDepth(610).setAlpha(0);
      this.time.delayedCall(espera, () => {
        sonar('puerta');
        this.tweens.add({ targets: p, alpha: 1, duration: 250 });
      });
      // Primero caminan por el parqueadero hasta el andén...
      this.time.delayedCall(espera + 700, () => {
        p.setFlipX(true).play(clave); // el dibujo mira a la izquierda: se voltea
        this.tweens.add({ targets: p, x: 357, y: 214, duration: (357 - x) * 14, onUpdate: () => sonar('paso', 270), onComplete: () => {
          // ...y suben de espaldas hasta la puerta.
          p.stop();
          p.setFlipX(false);
          p.setTexture(`${nombre}_poses`, 1);
          this.tweens.add({ targets: p, x: 332, y: 187, scale: 1.2, duration: 1300, onUpdate: () => sonar('paso', 270), onComplete: () => {
            sonar('puerta');
            this.tweens.add({ targets: p, alpha: 0, duration: 300 });
          } });
        } });
      });
    };
    bajarse('camilo', 800, 112, 212);
    bajarse('mariana', 1900, 106, 216);
    this.time.delayedCall(8200, () => this.ganar());
  }

  // Abolladuras, vidrio roto, sangre y humo sobre la camioneta parqueada del fondo.
  camionetaGolpeada() {
    const g = this.add.graphics().setDepth(601);
    const poli = (color, puntos, alfa = 1) => g.fillStyle(color, alfa).fillPoints(puntos.map(([x, y]) => ({ x, y })), true);
    // La placa de ustedes.
    g.fillStyle(0xf2d04a).fillRect(49, 192, 19, 6);
    this.letras(58.5, 195, 'UWU 067', 4, '#17121c').setDepth(602);
    // Vidrio de atrás estrellado.
    g.lineStyle(0.6, 0xe8f4ff);
    for (const [x, y] of [[43, 165], [50, 173], [66, 164], [75, 168], [70, 174], [55, 163]]) g.lineBetween(61, 169, x, y);
    g.strokeCircle(61, 169, 2.5);
    // Abolladuras, rayones y el stop derecho roto.
    poli(0x6d6478, [[40, 185], [47, 182], [51, 188], [45, 191]], 0.8);
    poli(0x6d6478, [[84, 196], [93, 192], [92, 201], [86, 202]], 0.8);
    poli(0x2e2834, [[76, 177], [81, 180], [78, 183], [83, 186], [75, 185]]);
    g.lineStyle(0.7, 0x4a4454).lineBetween(36, 195, 48, 201).lineBetween(70, 183, 88, 179).lineBetween(72, 186, 86, 184);
    g.fillStyle(0x8a1d24);
    for (const [x, y, r] of [[89, 186, 2.5], [92, 189, 1.2], [39, 180, 1.8], [80, 200, 1.4]]) g.fillCircle(x, y, r);
    g.fillRect(88, 187, 1.2, 6);
    // Humo saliendo de adelante.
    for (let i = 0; i < 5; i++) {
      const humo = this.add.circle(88, 162, 3, 0x55565e, 0.8).setDepth(603);
      this.tweens.add({ targets: humo, x: 100, y: 118, scale: 3, alpha: 0, duration: 2000, delay: i * 400, repeat: -1 });
    }
  }

  ganar() {
    sonar('victoria');
    this.add.rectangle(0, 0, ANCHO, ALTO, 0x000000, 0.75).setOrigin(0).setDepth(700);
    this.letras(ANCHO / 2, ALTO / 2, `¡Nivel 3 superado!\nLlegaron donde Camilo\nZombis eliminados: ${this.atropellados}`, 12, '#ffd54a').setDepth(701);
    // Después de unos segundos empieza el Nivel 4 (el ascensor).
    this.time.delayedCall(5000, () => this.scene.start('Nivel4'));
  }

  // --- Cada instante ----------------------------------------------------------------------
  update(tiempo, delta) {
    const t = this.teclas;
    const una = (tecla) => Phaser.Input.Keyboard.JustDown(tecla);
    if (this.fase === 'llegada') return;
    if (una(t.C)) {
      if (this.configurando) this.cerrarConfig();
      else this.abrirConfig();
      return;
    }
    if (this.configurando) {
      if ([una(t.A), una(t.D), una(t.LEFT), una(t.RIGHT)].some(Boolean)) {
        this.conductor = this.artillero;
        sonar('interruptor');
        this.sentar();
        this.mostrarPapeles();
      } else if ([una(t.ENTER), una(t.SPACE)].some(Boolean)) {
        sonar('bip');
        this.cerrarConfig();
      }
      return;
    }
    if (!this.manejando) {
      const listo = [una(t.ENTER), una(t.SPACE)].some(Boolean);
      if (this.fase === 'charla') {
        const paso = this.time.now - this.desde;
        if ((listo && paso > 300) || (DEMO && paso > 3500)) this.siguienteFrase();
      } else if (listo || (DEMO && this.time.now - this.desde > 4500)) this.arrancar();
      return;
    }
    if (this.acabado) return;

    const dt = Math.min(delta, 50) / 1000;
    for (const b of BOTONES) if (una(t[b.tecla])) this.pulsar(b.id);

    const mando = CONTROLES[this.conductor];
    const auto = DEMO ? jugarSolo(this, { velocidad: VELOCIDAD, choque: CHOQUE }) : null;
    const giro = auto ? auto.giro : (t[mando.der].isDown ? 1 : 0) - (t[mando.izq].isDown ? 1 : 0);
    const disparando = this.apuntar(auto);
    if (disparando) this.disparar(tiempo);
    else this.balas = Math.min(BALAS, this.balas + 6 * dt);
    this.lado = Phaser.Math.Clamp(this.lado + giro * 1.5 * dt, -0.75, 0.75);
    this.carro.y = Math.floor(tiempo / 90) % 2; // vibra con el motor
    for (const p of Object.values(this.quien)) p.angle = giro * 4; // se inclinan al girar
    this.volante.angle = Phaser.Math.Linear(this.volante.angle, giro * 50, 0.2);

    this.recorrido += VELOCIDAD * dt;
    // Puentes, semáforos y zombis gigantes salen en sitios fijos del camino.
    if (this.puentes.length && this.recorrido + LEJOS >= this.puentes[0]) {
      this.puentes.shift();
      this.crearCosa('puente', 'puente', 0, LEJOS);
    }
    if (this.recorrido > this.proximoSemaforo && this.recorrido < META - LEJOS) {
      this.proximoSemaforo += 190;
      for (const lado of [-1.12, 1.12]) this.crearCosa('poste', 'semaforo', lado, LEJOS);
      this.cosas.slice(-2).forEach((c) => (c.deUnaVez = true));
    }
    if (this.recorrido > this.proximoGigante && this.recorrido < META - 200 && !this.cosas.some((c) => c.tipo === 'gigante')) {
      this.proximoGigante = this.recorrido + 200;
      this.crearGigante();
    }
    this.revisarCola();
    if (this.time.now > this.proximaOleada && this.recorrido < META - LEJOS) {
      this.oleada();
      this.proximaOleada = this.time.now + Phaser.Math.Between(600, 950);
    }

    for (const c of [...this.cosas]) {
      const antes = c.z;
      c.z -= (VELOCIDAD + (c.propia || 0)) * dt;
      if (c.s.texture.key.startsWith('carro-fuego')) c.s.setTexture(`carro-fuego-${Math.floor(tiempo / 130) % 2}`);
      if (c.huye) c.u = Phaser.Math.Clamp(c.u + c.huye * 1.6 * dt, -1.3, 1.3);
      // ¿Acaba de llegar a la altura del carro y está en nuestro camino?
      if (c.tipo !== 'puente' && antes > CHOQUE && c.z <= CHOQUE && Math.abs(c.u - this.lado) < (c.tipo === 'zombi' ? 0.38 : c.tipo === 'gigante' ? 0.85 : 0.45)) {
        if (c.tipo === 'zombi') {
          sonar('atropello');
          sonar('quejido');
          this.cameras.main.shake(120, 0.006);
          this.matarZombi(c);
          if (!this.momentoDicho) {
            this.momentoDicho = true;
            this.cola.push(['mariana', '¡Llegó mi momento! Esperé toda mi vida para atropellar.']);
          }
          this.danar(DANO_ZOMBI);
          if (this.acabado) return;
          continue;
        }
        if (c.tipo === 'gigante') {
          this.quitar(c);
          sonar('atropello');
          this.cameras.main.shake(450, 0.025);
          this.cameras.main.flash(200, 180, 30, 30);
          this.danar(DANO_GIGANTE);
          if (this.acabado) return;
          continue;
        }
        if (c.tipo === 'obstaculo') {
          // Chocar contra un carro (andando, chocado o en llamas) es perder de una.
          // La barrera solo abolla.
          const esCarro = /^(auto|carro)/.test(c.s.texture.key);
          if (!esCarro) this.quitar(c);
          this.chocar(esCarro ? 100 : DANO_CHOQUE);
          if (this.acabado) return;
          continue;
        }
      }
      if (c.z < 4.8) {
        // Ya quedó atrás. Lo de los lados vuelve a aparecer al fondo, según el tramo.
        if ((c.tipo === 'lado' || c.tipo === 'poste') && !c.deUnaVez) {
          c.z += LEJOS - 4.8;
          if (c.tipo === 'lado') c.s.setTexture(texturaLado(this.recorrido + c.z, c.u));
        } else this.quitar(c);
      }
    }

    this.dibujar();
    this.mostrarDano(tiempo);
    if (this.recorrido >= META) this.llegar();
  }

  // La UAO: UN edificio largo de ladrillo al lado izquierdo, con la fachada mirando a la
  // calle y su reja negra adelante. Cada punto de la fachada se define con la distancia a
  // lo largo del camino (d) y la altura; lo de lejos sale más pequeño, como todo lo demás.
  dibujarUAO(centro) {
    const g = this.muro;
    g.clear();
    const desde = 0.5 * META; // donde empieza y termina el tramo de la UAO
    const hasta = 0.7 * META;
    const cerca = Math.max(desde, this.recorrido + 6);
    const lejos = Math.min(hasta, this.recorrido + LEJOS);
    if (lejos <= cerca) return;
    // La pared va al fondo de la calle: postes, zombis y carros se ven por delante de ella,
    // y solo tapa lo que está más allá de donde termina el edificio.
    g.setDepth(10 + LEJOS - (lejos - this.recorrido));

    const punto = (d, u, altura) => {
      const y = yDe(d - this.recorrido);
      const w = anchoDe(y);
      return { x: centro(y) + u * w, y: y - altura * w };
    };
    // Un pedazo de pared entre las distancias d0 y d1 y las alturas h0 y h1.
    const pared = (color, d0, d1, h0, h1, u = -1.75) => {
      const a = Math.max(d0, cerca);
      const b = Math.min(d1, lejos);
      if (b <= a) return;
      g.fillStyle(color).fillPoints([punto(a, u, h0), punto(a, u, h1), punto(b, u, h1), punto(b, u, h0)], true);
    };

    pared(0xa5472f, desde, hasta, 0, 1.15); // ladrillo
    for (let h = 0.08; h < 1.1; h += 0.11) pared(0x8a3826, desde, hasta, h, h + 0.012);
    pared(0xe8e0d0, desde, hasta, 1.15, 1.2); // el borde de arriba
    pared(0x5e2a1e, desde, hasta, 0, 0.06);
    for (let d = desde + 2; d < hasta - 6; d += 9) {
      for (const h of [0.18, 0.5]) {
        pared(0x17121c, d, d + 5, h, h + 0.22);
        pared(0x2b4256, d + 0.5, d + 4.5, h + 0.02, h + 0.2);
      }
    }
    // Letreros "UAO", letra por letra sobre la pared.
    const letras = { U: ['101', '101', '101', '101', '111'], A: ['111', '101', '111', '101', '101'], O: ['111', '101', '101', '101', '111'] };
    for (let d = desde + 8; d < hasta - 20; d += 55) {
      pared(0xf2eee4, d, d + 18, 0.79, 1.1);
      ['U', 'A', 'O'].forEach((l, i) =>
        letras[l].forEach((fila, y) =>
          [...fila].forEach((v, x) => {
            if (v !== '1') return;
            const s = d + 2 + (i * 4 + x) * 1.3;
            const h = 1.06 - y * 0.05;
            pared(0x8a1c1c, s, s + 1.3, h - 0.05, h);
          })
        )
      );
    }
    // La reja negra, un poco más cerca de la calle.
    for (const h of [0.07, 0.24]) pared(0x0d0d10, desde, hasta, h, h + 0.02, -1.48);
    for (let d = Math.ceil(cerca / 2) * 2; d < lejos; d += 2) pared(0x0d0d10, d, d + 0.3, 0, 0.3, -1.48);
  }

  dibujar() {
    const g = this.suelo;
    g.clear();
    // Qué tan tarde es: 0 = de día, 1 = ya oscuro.
    const tarde = Phaser.Math.Clamp((this.recorrido / META - 0.1) / 0.7, 0, 1);
    this.cielo.clear();
    CIELO_DIA.forEach((color, i) => this.cielo.fillStyle(mezclar(color, CIELO_NOCHE[i], tarde)).fillRect(0, i * 12, ANCHO, 12));
    const centro = (y) => ANCHO / 2 - this.lado * CAMARA_SIGUE * anchoDe(y);
    for (let y = HORIZONTE; y < ALTO; y++) {
      const mundo = CAMARA / (y - HORIZONTE + 0.5) + this.recorrido;
      const franja = Math.floor(mundo / 6) % 2 === 0;
      const w = anchoDe(y);
      const x = centro(y);
      g.fillStyle(tramoDe(mundo).tierra[franja ? 0 : 1]).fillRect(0, y, ANCHO, 1); // tierra
      g.fillStyle(franja ? 0x827d77 : 0x6f6a66).fillRect(x - w * 1.4, y, w * 2.8, 1); // andenes
      g.fillStyle(franja ? 0x3a383f : 0x34323a).fillRect(x - w, y, w * 2, 1); // carretera
      g.fillStyle(0xd8d4cc).fillRect(x - w, y, w * 0.03, 1).fillRect(x + w * 0.97, y, w * 0.03, 1);
      if (franja) g.fillStyle(0xf2d04a).fillRect(x - w * 0.34, y, w * 0.025, 1).fillRect(x + w * 0.32, y, w * 0.025, 1);
    }
    this.ciudad.x = -this.lado * 3;
    this.dibujarUAO(centro);
    this.carro.x = ANCHO / 2 + this.lado * (1 - CAMARA_SIGUE) * anchoDe(yDe(CHOQUE));
    this.farolas.x = this.carro.x;

    for (const c of this.cosas) {
      const y = yDe(c.z);
      const w = anchoDe(y);
      const escala = w / { lado: 64, poste: 80, obstaculo: 120, zombi: 105, gigante: 44, puente: 66 }[c.tipo];
      // Todos los zombis se ven de la misma altura, aunque sus dibujos midan distinto.
      const ajuste = c.tipo === 'zombi' ? 35 / talla(c.s.texture.key).alto : 1;
      c.s.setVisible(c.z < LEJOS).setPosition(centro(y) + c.u * w, y).setScale(escala * ajuste);
      // Lo más cercano tapa a lo más lejano: así el puente pasa por detrás de los edificios.
      c.s.setDepth(10 + (LEJOS - c.z));
      // El gigante es bien ancho: ocupa dos de los tres carriles.
      if (c.tipo === 'gigante') c.s.setScale(w / 17, w / 28);
      if (c.barra) {
        // La barrita de vida sobre su cabeza (se va acortando con cada bala).
        c.barra.setPosition(c.s.x, Math.max(40, y - c.s.displayHeight - 4)).setDepth(299).setVisible(c.s.visible);
        c.barra.width = c.salud * 2.4;
        c.barra.setOrigin(0.5);
      }
      if (c.tipo === 'zombi') c.s.setFlipX(c.huye > 0);
      // De noche, lo que está lejos se ve oscuro si las luces están apagadas.
      if (this.time.now < (c.destello || 0)) c.s.setTintFill(0xffffff);
      else if (!this.luces && c.z > 30 && tarde > 0.6) c.s.setTint(0x555a78);
      else if (c.tipo === 'gigante') c.s.setTint(0xb6e070);
      else c.s.clearTint();
    }
    // Va anocheciendo: al avanzar, cada vez hace más falta prender las luces.
    this.noche.setAlpha(tarde * (this.luces ? 0.22 : 0.55));
    if (this.manejando) {
      this.hud.setText(`Zombis: ${this.atropellados}  Balas: ${Math.floor(this.balas)}`);
      this.avance.setText(`${tramoDe(this.recorrido).nombre} · ${Math.floor((100 * Math.min(this.recorrido, META)) / META)}%`);
      this.barra.width = this.salud;
      this.barra.fillColor = this.salud > 40 ? 0x66dd55 : 0xee5544;
      this.botones.granada.estado.setText(`quedan ${this.granadas}`);
      this.botones.pito.estado.setText(this.time.now < this.espera.pito ? 'espera...' : 'listo');
      this.botones.luces.estado.setText(this.luces ? 'prendidas' : 'apagadas');
    }
  }
}
