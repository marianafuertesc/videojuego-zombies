import Phaser from 'phaser';
import { globoPixel, ESCALA_GLOBO } from './globo-pixel.js';
import { sonar, motor } from './sonidos.js';

// Nivel 3: la carretera, vista desde dentro del carro.
// Mariana maneja: A / D (o flechas). Botones del tablero: 1 granada, 2 pito, 3 luces.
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

const yDe = (z) => HORIZONTE + CAMARA / z;
const anchoDe = (y) => (y - HORIZONTE) * 1.5 + 4; // media carretera a la altura y

const CHARLA = [
  ['mariana', 'Tenemos las armas, pero necesitamos ropa, comida y municiones.'],
  ['camilo', 'Está bien, podemos ir a mi apartamento.'],
  ['mariana', 'Sí, ese es el mejor lugar para ir, porque hay municiones, según Camilo.'],
  ['mariana', '¡Llegó mi momento! Esperé toda mi vida para atropellar zombis.'],
  ['mariana', '¡Agárrate!'],
];

// El camino por tramos. `hasta` = porcentaje del recorrido; `lados` = lo que se ve a los
// lados en ese tramo. Para agregar un lugar nuevo: se dibuja y se pone aquí.
const TRAMOS = [
  { hasta: 0.25, nombre: 'Centro en llamas', lados: ['edificio-a', 'edificio-b'], tierra: [0x2c3128, 0x323830] },
  { hasta: 0.5, nombre: 'Barrio de casas', lados: ['casa-a', 'casa-b', 'casa-a', 'arbol'], tierra: [0x3f5a32, 0x48663a] },
  { hasta: 0.75, nombre: 'Zona de árboles', lados: ['arbol', 'palma', 'arbol'], tierra: [0x2f6a34, 0x397a3e] },
  { hasta: 0.9, nombre: 'Zona de tiendas', lados: ['gasolinera', 'tienda', 'arbol'], tierra: [0x4a463c, 0x545044] },
  { hasta: 9, nombre: 'Llegando donde Camilo', lados: ['conjunto', 'palma'], tierra: [0x3f5a32, 0x48663a] },
];
const tramoDe = (distancia) => TRAMOS.find((t) => distancia / META < t.hasta);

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
  lienzo(escena, 'carro-chocado', 48, 34, (r) => {
    r('#101014', 4, 24, 10, 9);
    r('#101014', 34, 24, 10, 9);
    r('#8e2f2a', 1, 13, 46, 15);
    r('#a23a33', 8, 3, 31, 11);
    r('#23303c', 11, 5, 11, 8);
    r('#23303c', 25, 5, 11, 8);
    r('#ffd27a', 3, 16, 6, 4);
    r('#ffd27a', 39, 16, 6, 4);
    r('#ff6a1a', 20, 0, 8, 5);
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
    }
    this.load.spritesheet('zombi', 'assets/personajes/zombi.png', { frameWidth: 34, frameHeight: 38 });
    for (const v of ['zombi_chica', 'zombi_balde']) {
      this.load.spritesheet(v, `assets/personajes/${v}.png`, { frameWidth: 34, frameHeight: 42 });
    }
  }

  create(datos) {
    crearDibujos(this);
    for (const v of ['zombi', 'zombi_chica', 'zombi_balde']) {
      if (!this.anims.exists('calle-' + v)) {
        this.anims.create({ key: 'calle-' + v, frames: this.anims.generateFrameNumbers(v, { start: 1, end: 4 }), frameRate: 6, repeat: -1 });
      }
    }
    this.cameras.main.setOrigin(0, 0).setZoom(ZOOM).fadeIn(600, 0, 0, 0);
    this.vidas = datos.vidas ?? 3;
    this.salud = 100;
    this.recorrido = datos.recorrido ?? 0;
    this.atropellados = datos.atropellados ?? 0;
    this.granadas = 3;
    this.luces = false;
    this.lado = 0; // posición del carro: -0.7 (izquierda) a 0.7 (derecha)
    this.cosas = [];
    this.espera = { granada: 0, pito: 0 };
    this.acabado = false;

    // Cielo en franjas (cambia de color al avanzar) y la ciudad chiquita al fondo.
    this.cielo = this.add.graphics().setDepth(0);
    this.ciudad = this.add.image(0, HORIZONTE, 'ciudad').setOrigin(0, 1).setDepth(1);
    this.suelo = this.add.graphics().setDepth(2);
    // La oscuridad de la noche y el chorro de luz de las farolas del carro.
    this.noche = this.add.rectangle(0, 0, ANCHO, ALTO, 0x060818, 1).setOrigin(0).setDepth(300);
    this.farolas = this.add.graphics().setDepth(301).setVisible(false);
    this.farolas.fillStyle(0xfff2b0, 0.16).fillTriangle(125, 160, 165, 92, 235, 92).fillTriangle(125, 160, 235, 92, 275, 160);

    this.crearCabina();
    this.crearHUD();

    // Cosas a los dos lados, repartidas a lo largo de la calle según el tramo.
    for (let z = 10; z < LEJOS; z += 9) {
      for (const lado of [-1, 1]) {
        this.crearCosa('lado', Phaser.Math.RND.pick(tramoDe(this.recorrido + z).lados), lado * 2.1, z);
      }
      if (z % 2) this.crearCosa('poste', 'poste', z % 4 > 1 ? 1.2 : -1.2, z + 4);
    }

    const K = Phaser.Input.Keyboard.KeyCodes;
    this.teclas = this.input.keyboard.addKeys({ A: K.A, D: K.D, LEFT: K.LEFT, RIGHT: K.RIGHT, ENTER: K.ENTER, SPACE: K.SPACE, ONE: K.ONE, TWO: K.TWO, THREE: K.THREE });

    this.motor = null;
    this.events.once('shutdown', () => this.motor && this.motor.apagar());

    this.frase = -1;
    this.globo = null;
    this.manejando = false;
    if (datos.sinCharla) this.arrancar();
    else this.siguienteFrase();
    this.dibujar();
  }

  // El carro: angosto, en el centro, con parabrisas, capó, espejos, volante, pantalla
  // en el tablero y las cabezas de los dos, pegaditas.
  crearCabina() {
    const poli = (g, color, puntos) => g.fillStyle(color).fillPoints(puntos.map(([x, y]) => ({ x, y })), true);
    const g = this.add.graphics().setDepth(400);
    // Capó blanco.
    poli(g, 0x101216, [[138, 158], [262, 158], [300, 178], [100, 178]]);
    poli(g, 0xdfe4ea, [[141, 160], [259, 160], [295, 178], [105, 178]]);
    g.fillStyle(0xb8c0ca).fillRect(170, 162, 2, 14).fillRect(228, 162, 2, 14);
    // Parales y techo (delgados, para que se vea la calle).
    poli(g, 0x15161b, [[101, 178], [110, 178], [128, 62], [121, 62]]);
    poli(g, 0x15161b, [[299, 178], [290, 178], [272, 62], [279, 62]]);
    poli(g, 0x15161b, [[121, 56], [279, 56], [279, 64], [121, 64]]);
    // Puertas, espejos y tablero.
    for (const x of [78, 303]) {
      g.fillStyle(0x101216).fillRect(x, 164, 19, 14);
      g.fillStyle(0xdfe4ea).fillRect(x + 2, 166, 15, 10);
      g.fillStyle(0x8fb4c8).fillRect(x + 4, 168, 11, 6);
    }
    poli(g, 0xdfe4ea, [[100, 176], [300, 176], [316, 225], [84, 225]]);
    poli(g, 0x23252e, [[104, 176], [296, 176], [308, 225], [92, 225]]);
    g.fillStyle(0x3a3d48).fillRect(104, 176, 192, 3);
    // Velocímetro y rejillas del aire.
    for (const x of [112, 124]) g.fillStyle(0x0c0d10).fillCircle(x, 186, 5).fillStyle(0xff7a3a).fillRect(x, 183, 1, 4);
    for (const x of [270, 283]) {
      g.fillStyle(0x0c0d10).fillRect(x, 182, 11, 8);
      g.fillStyle(0x6b707c).fillRect(x + 1, 184, 9, 1).fillRect(x + 1, 187, 9, 1);
    }
    // Espejo retrovisor con un ambientador que se mece.
    g.fillStyle(0x15161b).fillRect(187, 63, 26, 9);
    g.fillStyle(0x8aa0b0).fillRect(189, 65, 22, 5);
    this.colgante = this.add.container(200, 72).setDepth(401);
    this.colgante.add([this.add.rectangle(0, 0, 1, 9, 0x15161b).setOrigin(0.5, 0), this.add.triangle(0, 13, 0, 10, 4, 0, 8, 10, 0x3fae5a)]);

    this.volante = this.add.image(137, 198, 'volante').setDepth(405);

    // La pantalla del tablero, alta, con los tres botones.
    this.add.rectangle(200, 193, 68, 62, 0x0c0d10).setStrokeStyle(2, 0x8a8f9c).setDepth(402);
    this.botones = {};
    BOTONES.forEach((b, i) => {
      const y = 173 + i * 20;
      const fondo = this.add.rectangle(200, y, 62, 18, 0x1c2633).setDepth(403).setInteractive({ useHandCursor: true });
      fondo.on('pointerdown', () => this.pulsar(b.id));
      this.letras(200, y - 4, `${b.numero} ${b.nombre}`, 7, '#ffffff').setDepth(404);
      const estado = this.letras(200, y + 4, '', 6, '#46d27a').setDepth(404);
      this.botones[b.id] = { fondo, estado };
    });

    // Solo se ve la cabeza y un pedacito del cuerpo.
    this.quien = {};
    for (const [nombre, x] of [['mariana', 139], ['camilo', 261]]) {
      this.quien[nombre] = this.add.sprite(x, 244, `${nombre}_poses`, 1).setOrigin(0.5, 1).setScale(2.5).setDepth(410);
    }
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

  // --- La charla antes de arrancar ----------------------------------------------------
  siguienteFrase() {
    if (this.globo) this.globo.destroy();
    this.frase++;
    this.desde = this.time.now;
    if (this.frase >= CHARLA.length) {
      this.arrancar();
      return;
    }
    const [nombre, texto] = CHARLA[this.frase];
    const persona = this.quien[nombre];
    sonar('voz');
    // El globo se acerca al centro para que no se salga de la pantalla.
    this.globo = globoPixel(this, texto).setPosition(persona.x + (nombre === 'mariana' ? 6 : -6), 164).setScale(0).setDepth(420);
    this.tweens.add({ targets: this.globo, scale: ESCALA_GLOBO, duration: 220, ease: 'Back.easeOut' });
    this.avance.setText('Enter: seguir');
  }

  arrancar() {
    if (this.globo) this.globo.destroy();
    this.globo = null;
    this.manejando = true;
    sonar('motorEnciende');
    this.motor = motor();
    this.aviso('A / D: girar  ·  1, 2, 3: botones\n¡Atropellen zombis y esquiven lo demás!', 4500);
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
    const carril = () => Phaser.Math.RND.pick([-0.6, 0, 0.6]) + Phaser.Math.FloatBetween(-0.12, 0.12);
    if (Math.random() < 0.35) {
      this.crearCosa('obstaculo', Math.random() < 0.5 ? 'carro-chocado' : 'barrera', carril(), LEJOS);
    } else {
      const cuantos = Phaser.Math.Between(1, 3);
      for (let i = 0; i < cuantos; i++) {
        this.crearCosa('zombi', Phaser.Math.RND.pick(['zombi', 'zombi_chica', 'zombi_balde']), carril(), LEJOS - i * 5);
      }
    }
  }

  quitar(cosa) {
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
    // Granada: vuela hacia adelante y explota, limpiando todo lo que haya cerca.
    this.espera.granada = this.time.now + 1500;
    this.granadas--;
    sonar('lanzar');
    const bomba = this.add.image(262, 180, 'granada').setScale(3).setDepth(295);
    this.tweens.add({ targets: bomba, x: ANCHO / 2, scale: 1, angle: 540, duration: 700 });
    this.tweens.add({ targets: bomba, y: 70, duration: 350, yoyo: false, ease: 'Sine.easeOut', onComplete: () => this.tweens.add({ targets: bomba, y: yDe(26), duration: 350, ease: 'Sine.easeIn' }) });
    this.time.delayedCall(720, () => {
      bomba.destroy();
      sonar('explosion');
      this.cameras.main.shake(350, 0.012);
      const fuego = this.add.circle(ANCHO / 2, yDe(26) - 10, 8, 0xffd54a).setDepth(296);
      this.tweens.add({ targets: fuego, radius: 70, alpha: 0, duration: 450, onUpdate: () => fuego.setFillStyle(0xff8a2a), onComplete: () => fuego.destroy() });
      for (const c of [...this.cosas]) {
        if (c.z < 12 || c.z > 55 || Math.abs(c.u) > 1) continue;
        if (c.tipo === 'zombi') this.matarZombi(c);
        else if (c.tipo === 'obstaculo') this.quitar(c);
      }
    });
  }

  chocar() {
    this.salud = Math.max(0, this.salud - 25);
    sonar('choque');
    this.cameras.main.shake(350, 0.018);
    this.cameras.main.flash(200, 180, 30, 30);
    if (this.salud > 0) return;
    this.acabado = true;
    this.vidas--;
    sonar('caida');
    if (this.motor) this.motor.apagar();
    this.aviso(this.vidas > 0 ? `¡Se dañó el carro!\nQuedan ${this.vidas} vida${this.vidas === 1 ? '' : 's'}` : 'Los infectaron...', 2500);
    const quedan = this.vidas;
    this.time.delayedCall(2500, () => this.scene.restart({ vidas: quedan > 0 ? quedan : 3, sinCharla: true }));
  }

  ganar() {
    this.acabado = true;
    if (this.motor) this.motor.apagar();
    sonar('victoria');
    this.add.rectangle(0, 0, ANCHO, ALTO, 0x000000, 0.75).setOrigin(0).setDepth(600);
    this.letras(ANCHO / 2, ALTO / 2, `¡Llegaron al apartamento de Camilo!\nZombis atropellados: ${this.atropellados}\n(continuará...)`, 12, '#ffd54a').setDepth(601);
  }

  // --- Cada instante ----------------------------------------------------------------------
  update(tiempo, delta) {
    const t = this.teclas;
    const una = (tecla) => Phaser.Input.Keyboard.JustDown(tecla);
    if (!this.manejando) {
      const pulsada = [una(t.ENTER), una(t.SPACE)].some(Boolean);
      if (pulsada || this.time.now - this.desde > 4500) this.siguienteFrase();
      return;
    }
    if (this.acabado) return;

    const dt = Math.min(delta, 50) / 1000;
    for (const b of BOTONES) if (una(t[b.tecla])) this.pulsar(b.id);

    const giro = (t.D.isDown || t.RIGHT.isDown ? 1 : 0) - (t.A.isDown || t.LEFT.isDown ? 1 : 0);
    this.lado = Phaser.Math.Clamp(this.lado + giro * 1.3 * dt, -0.75, 0.75);
    for (const p of Object.values(this.quien)) p.angle = giro * 3; // se inclinan al girar
    this.volante.angle = Phaser.Math.Linear(this.volante.angle, giro * 50, 0.2);
    this.colgante.angle = Phaser.Math.Linear(this.colgante.angle, -giro * 25 + Math.sin(tiempo / 220) * 6, 0.1);
    this.motor.tono(58 + Math.abs(giro) * 8 + Math.sin(tiempo / 90) * 3);

    this.recorrido += VELOCIDAD * dt;
    if (this.time.now > this.proximaOleada && this.recorrido < META - LEJOS) {
      this.oleada();
      this.proximaOleada = this.time.now + Phaser.Math.Between(700, 1400);
    }

    for (const c of [...this.cosas]) {
      const antes = c.z;
      c.z -= VELOCIDAD * dt;
      if (c.huye) c.u = Phaser.Math.Clamp(c.u + c.huye * 1.6 * dt, -1.3, 1.3);
      // ¿Acaba de llegar a la altura del carro y está en nuestro camino?
      if (antes > CHOQUE && c.z <= CHOQUE && Math.abs(c.u - this.lado) < (c.tipo === 'zombi' ? 0.36 : 0.42)) {
        if (c.tipo === 'zombi') {
          sonar('atropello');
          this.cameras.main.shake(120, 0.006);
          this.matarZombi(c);
          continue;
        }
        if (c.tipo === 'obstaculo') {
          this.quitar(c);
          this.chocar();
          continue;
        }
      }
      if (c.z < 4.8) {
        // Ya quedó atrás. Lo de los lados vuelve a aparecer al fondo, según el tramo.
        if (c.tipo === 'lado' || c.tipo === 'poste') {
          c.z += LEJOS - 4.8;
          if (c.tipo === 'lado') c.s.setTexture(Phaser.Math.RND.pick(tramoDe(this.recorrido + c.z).lados));
        } else this.quitar(c);
      }
    }

    this.dibujar();
    if (this.recorrido >= META) this.ganar();
  }

  dibujar() {
    const g = this.suelo;
    g.clear();
    // Qué tan tarde es: 0 = de día, 1 = ya oscuro.
    const tarde = Phaser.Math.Clamp((this.recorrido / META - 0.1) / 0.7, 0, 1);
    this.cielo.clear();
    CIELO_DIA.forEach((color, i) => this.cielo.fillStyle(mezclar(color, CIELO_NOCHE[i], tarde)).fillRect(0, i * 12, ANCHO, 12));
    const centro = (y) => ANCHO / 2 - this.lado * anchoDe(y);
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

    for (const c of this.cosas) {
      const y = yDe(c.z);
      const w = anchoDe(y);
      const escala = w / { lado: 64, poste: 80, obstaculo: 120, zombi: 105 }[c.tipo];
      c.s.setVisible(c.z < LEJOS).setPosition(centro(y) + c.u * w, y).setScale(escala).setDepth(10 + (LEJOS - c.z));
      if (c.tipo === 'zombi') c.s.setFlipX(c.huye > 0);
      // De noche, lo que está lejos se ve oscuro si las luces están apagadas.
      if (!this.luces && c.z > 30 && tarde > 0.6) c.s.setTint(0x555a78);
      else c.s.clearTint();
    }
    // Va anocheciendo: al avanzar, cada vez hace más falta prender las luces.
    this.noche.setAlpha(tarde * (this.luces ? 0.22 : 0.55));
    if (this.manejando) {
      this.hud.setText(`Vidas: ${'♥'.repeat(Math.max(0, this.vidas))}  Atropellados: ${this.atropellados}`);
      this.avance.setText(`${tramoDe(this.recorrido).nombre} · ${Math.floor((100 * Math.min(this.recorrido, META)) / META)}%`);
      this.barra.width = this.salud;
      this.barra.fillColor = this.salud > 40 ? 0x66dd55 : 0xee5544;
      this.botones.granada.estado.setText(`quedan ${this.granadas}`);
      this.botones.pito.estado.setText(this.time.now < this.espera.pito ? 'espera...' : 'listo');
      this.botones.luces.estado.setText(this.luces ? 'prendidas' : 'apagadas');
    }
  }
}
