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
  ['camilo', 'Bueno... ¿y ahora qué hacemos?'],
  ['mariana', 'Primero, salir de la universidad.'],
  ['camilo', '¿Y a dónde vamos?'],
  ['mariana', 'Todavía no sé, pero quedarnos quietos no es opción.'],
  ['camilo', 'Amor... la calle está llena de zombis.'],
  ['mariana', '¡Llegó mi momento! Esperé toda mi vida para atropellar zombis.'],
  ['camilo', 'Listo... yo me encargo de los botones.'],
  ['mariana', '¡Agárrate!'],
];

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

    // Cielo en franjas y la ciudad chiquita al fondo.
    const cielo = this.add.graphics().setDepth(0);
    ['#2b1d3c', '#4a2545', '#702f46', '#9c4440', '#cc683c', '#ee9a48'].forEach((c, i) => {
      cielo.fillStyle(Phaser.Display.Color.HexStringToColor(c).color).fillRect(0, i * 12, ANCHO, 12);
    });
    this.ciudad = this.add.image(0, HORIZONTE, 'ciudad').setOrigin(0, 1).setDepth(1);
    this.suelo = this.add.graphics().setDepth(2);
    // La oscuridad de la noche y el chorro de luz de las farolas del carro.
    this.noche = this.add.rectangle(0, 0, ANCHO, ALTO, 0x060818, 0.25).setOrigin(0).setDepth(300);
    this.farolas = this.add.graphics().setDepth(301).setVisible(false);
    this.farolas.fillStyle(0xfff2b0, 0.16).fillTriangle(110, 186, 165, 92, 235, 92).fillTriangle(110, 186, 235, 92, 290, 186);

    this.crearCabina();
    this.crearHUD();

    // Edificios y postes a los dos lados, repartidos a lo largo de la calle.
    for (let z = 10; z < LEJOS; z += 9) {
      for (const lado of [-1, 1]) {
        this.crearCosa('edificio', (z + lado) % 2 ? 'edificio-a' : 'edificio-b', lado * 2.1, z);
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

  // Techo, parales, capó, tablero con botones y las cabezas de los dos (abajo del todo).
  crearCabina() {
    const g = this.add.graphics().setDepth(400);
    g.fillStyle(0x15161b).fillRect(0, 0, ANCHO, 8);
    g.fillTriangle(0, 0, 26, 0, 0, 160).fillTriangle(ANCHO, 0, ANCHO - 26, 0, ANCHO, 160);
    g.fillStyle(0xdfe4ea).fillTriangle(60, 196, 120, 180, 120, 196).fillRect(120, 180, 160, 16).fillTriangle(280, 180, 340, 196, 280, 196);
    g.fillStyle(0x23252e).fillRect(0, 192, ANCHO, 33);
    g.fillStyle(0x3a3d48).fillRect(0, 192, ANCHO, 2);

    this.botones = {};
    for (const b of BOTONES) {
      const fondo = this.add.rectangle(b.x, 209, 54, 26, 0x101115).setStrokeStyle(1, 0x8a8f9c).setDepth(401).setInteractive({ useHandCursor: true });
      fondo.on('pointerdown', () => this.pulsar(b.id));
      this.letras(b.x, 203, `${b.numero} ${b.nombre}`, 7, '#ffffff').setDepth(402);
      const estado = this.letras(b.x, 215, '', 7, '#46d27a').setDepth(402);
      this.botones[b.id] = { fondo, estado };
    }

    // Solo se ve la cabeza y un pedacito del cuerpo.
    this.quien = {};
    for (const [nombre, x] of [['mariana', 52], ['camilo', 348]]) {
      this.quien[nombre] = this.add.sprite(x, 265, `${nombre}_poses`, 1).setOrigin(0.5, 1).setScale(3.4).setDepth(410);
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
    this.avance = this.letras(ANCHO / 2, 33, '', 7, '#ffd54a').setDepth(500);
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
    this.globo = globoPixel(this, texto).setPosition(persona.x + (nombre === 'mariana' ? 16 : -16), 158).setScale(0).setDepth(420);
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
    this.cartel = this.letras(ANCHO / 2, 52, texto, 9, '#ffffff').setDepth(500).setBackgroundColor('#000000aa').setPadding(5, 3, 5, 3);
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
    boton.fondo.setFillStyle(0x3a3d48);
    this.time.delayedCall(120, () => boton.fondo.setFillStyle(0x101115));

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
    const bomba = this.add.image(330, 180, 'granada').setScale(3).setDepth(295);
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
    this.letras(ANCHO / 2, ALTO / 2, `¡Primer tramo superado!\nZombis atropellados: ${this.atropellados}\n(continuará...)`, 12, '#ffd54a').setDepth(601);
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
      if (antes > CHOQUE && c.z <= CHOQUE && Math.abs(c.u - this.lado) < (c.tipo === 'zombi' ? 0.3 : 0.36)) {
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
        // Ya quedó atrás. Los edificios y postes vuelven a aparecer al fondo.
        if (c.tipo === 'edificio' || c.tipo === 'poste') c.z += LEJOS - 4.8;
        else this.quitar(c);
      }
    }

    this.dibujar();
    if (this.recorrido >= META) this.ganar();
  }

  dibujar() {
    const g = this.suelo;
    g.clear();
    const centro = (y) => ANCHO / 2 - this.lado * anchoDe(y);
    for (let y = HORIZONTE; y < 196; y++) {
      const mundo = CAMARA / (y - HORIZONTE + 0.5) + this.recorrido;
      const franja = Math.floor(mundo / 6) % 2 === 0;
      const w = anchoDe(y);
      const x = centro(y);
      g.fillStyle(franja ? 0x2c3128 : 0x323830).fillRect(0, y, ANCHO, 1); // tierra
      g.fillStyle(franja ? 0x827d77 : 0x6f6a66).fillRect(x - w * 1.4, y, w * 2.8, 1); // andenes
      g.fillStyle(franja ? 0x3a383f : 0x34323a).fillRect(x - w, y, w * 2, 1); // carretera
      g.fillStyle(0xd8d4cc).fillRect(x - w, y, w * 0.03, 1).fillRect(x + w * 0.97, y, w * 0.03, 1);
      if (franja) g.fillStyle(0xf2d04a).fillRect(x - w * 0.34, y, w * 0.025, 1).fillRect(x + w * 0.32, y, w * 0.025, 1);
    }
    this.ciudad.x = -this.lado * 3;

    for (const c of this.cosas) {
      const y = yDe(c.z);
      const w = anchoDe(y);
      const escala = w / { edificio: 62, poste: 80, obstaculo: 120, zombi: 105 }[c.tipo];
      c.s.setVisible(c.z < LEJOS).setPosition(centro(y) + c.u * w, y).setScale(escala).setDepth(10 + (LEJOS - c.z));
      if (c.tipo === 'zombi') c.s.setFlipX(c.huye > 0);
      // De noche, lo que está lejos se ve oscuro si las luces están apagadas.
      if (!this.luces && c.z > 30) c.s.setTint(0x555a78);
      else c.s.clearTint();
    }
    // Va anocheciendo: al avanzar, cada vez hace más falta prender las luces.
    this.noche.setAlpha((this.luces ? 0.12 : 0.2) + (this.luces ? 0.13 : 0.45) * Math.min(1, this.recorrido / 900));

    if (this.manejando) {
      this.hud.setText(`Vidas: ${'♥'.repeat(Math.max(0, this.vidas))}  Atropellados: ${this.atropellados}`);
      this.avance.setText(`Recorrido: ${Math.floor((100 * Math.min(this.recorrido, META)) / META)}%`);
      this.barra.width = this.salud;
      this.barra.fillColor = this.salud > 40 ? 0x66dd55 : 0xee5544;
      this.botones.granada.estado.setText(`quedan ${this.granadas}`);
      this.botones.pito.estado.setText(this.time.now < this.espera.pito ? 'espera...' : 'listo');
      this.botones.luces.estado.setText(this.luces ? 'prendidas' : 'apagadas');
    }
  }
}
