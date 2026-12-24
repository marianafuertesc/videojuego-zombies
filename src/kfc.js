// Adentro del KFC: van a las pantallas de autoservicio, piden "lo de siempre" y se sientan.
import Phaser from 'phaser';
import { sonar } from './sonidos.js';
import { globoPixel } from './globo-pixel.js';
import { crearCelular, ponerMensaje, ponerMapa } from './selfie-soto.js';

const ANCHO = 400;
const ALTO = 225;
const ZOOM = 3;
const PISO = 218;
const ESCALA = 3.5; // tamaño de ustedes
const GLOBO = 0.95;
const MESA_X = 112; // centro de la mesa
const GASEOSAS_X = 228; // donde está la máquina de gaseosas

// Después del mensaje de Soto: cómo llegar hasta él.
const CHARLA_MIO = [
  ['camilo', 'Amor, Soto está muy lejos para caminar. Hay muchos zombis.'],
  ['mariana', 'Mira por la ventana, hay un MIO.'],
  ['camilo', 'Amore, está lleno de zombis. Es muy peligroso.'],
  ['mariana', 'Amore, solo tenemos que eliminarlos y tenemos nuestro propio Mercedes azul.'],
  ['mariana', 'No tenemos de otra.'],
  ['camilo', 'Vamos, amore. ¡Pero yo conduzco!'],
];

// Lo que hablan mientras comen. Cada frase se pasa con Enter.
const CHARLA_1 = [
  ['mariana', '¡Tenía un hambre, Camilo!'],
  ['camilo', 'Uy, sí, yo también.'],
  ['mariana', 'Pero súper sorprendente que KFC todavía funcione en medio de un apocalipsis zombi mundial.'],
  ['camilo', 'Increíble, amor.'],
  ['camilo', '¿Qué vamos a hacer ahora?'],
  ['camilo', 'El carro quedó prácticamente destruido y no podemos volver.'],
  ['mariana', 'No sé, amore.'],
  ['mariana', 'Déjame pensar. ¿Y me puedes traer más gaseosa, porfa?'],
  ['camilo', 'Claro, amore.'],
];
const CHARLA_2 = [
  ['camilo', '¿Dónde estará Soto?'],
  ['mariana', 'Ay, Camilo, ¿estás enamorado de Soto o qué?'],
];

export default class EscenaKFC extends Phaser.Scene {
  constructor() {
    super('KFC');
  }

  preload() {
    for (const n of ['mariana', 'camilo']) {
      this.load.spritesheet(n, `assets/personajes/${n}_caminar.png`, { frameWidth: 32, frameHeight: 32 });
    }
    this.load.image('kfc-adentro', 'assets/niveles/kfc.webp');
    this.load.spritesheet('soto', 'assets/personajes/soto.png', { frameWidth: 24, frameHeight: 47 });
    this.load.spritesheet('zombi', 'assets/personajes/zombi.png', { frameWidth: 34, frameHeight: 38 });
    for (const z of ['zombi_chica', 'zombi_balde']) {
      this.load.spritesheet(z, `assets/personajes/${z}.png`, { frameWidth: 34, frameHeight: 42 });
    }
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
    this.alturaGlobo = PISO - 104;
    this.piernas = {};
    this.pollo = {};

    this.historia();
  }

  // La escena, en orden. Lo que se habla avanza con Enter; lo demás pasa solo.
  async historia() {
    await this.esperar(500);
    this.caminar('camilo', 318, 2600);
    this.caminar('mariana', 262, 2200);
    await this.esperar(3100);
    this.quien.camilo.setFlipX(false); // mira a Mariana
    await this.charlar([
      ['camilo', '¿Lo de siempre?'],
      ['mariana', 'Obvio, amore.'],
      ['camilo', 'Mi mamita invita.'],
    ]);
    this.pedir();
    await this.esperar(3200);
    this.caminar('mariana', MESA_X - 46, 2000);
    this.caminar('camilo', MESA_X + 46, 2400);
    await this.esperar(2700);
    this.sentarse();
    await this.esperar(1100);
    this.servir();
    await this.esperar(1200);
    await this.sobremesa();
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

  esperar(ms) {
    return new Promise((listo) => this.time.delayedCall(ms, listo));
  }

  // Dice las frases una por una y espera el Enter de quien está hablando.
  async charlar(frases) {
    for (const [nombre, texto] of frases) {
      this.decir(nombre, texto);
      await this.esperar(300); // para que un Enter no se salte dos frases
      await this.esperarEnter(nombre);
    }
    this.globo.destroy();
    this.globo = null;
  }

  esperarEnter(nombre, x = ANCHO / 2) {
    const quien = nombre === 'mariana' ? 'Mariana' : 'Camilo';
    const aviso = this.letras(x, ALTO - 9, `${quien}: pulsa Enter ↵`, 9, '#ffd54a').setDepth(90).setBackgroundColor('#000000aa').setPadding(4, 1, 4, 1);
    return new Promise((listo) => {
      const alPulsar = (e) => {
        if (e.repeat) return; // dejarlo hundido no cuenta
        this.input.keyboard.off('keydown-ENTER', alPulsar);
        aviso.destroy();
        listo();
      };
      this.input.keyboard.on('keydown-ENTER', alPulsar);
    });
  }

  async sobremesa() {
    this.comer('mariana', 0);
    this.comer('camilo', 450);
    await this.charlar(CHARLA_1);
    await this.traerGaseosa();
    await this.charlar(CHARLA_2);
    await this.esperar(700);
    await this.mensajeDeSoto();
    await this.esperar(400);
    await this.irsePorElMio();
    this.letras(ANCHO - 48, ALTO - 9, 'Continuará...', 9, '#ffffff').setDepth(60).setBackgroundColor('#000000aa').setPadding(4, 1, 4, 1);
  }

  // A Camilo le vibra el celular, lo saca y aparece entero en la pantalla.
  async mensajeDeSoto() {
    const camilo = this.quien.camilo;
    this.pollo.camilo.destroy();
    this.tweens.killTweensOf(camilo);
    sonar('vibra');
    const aviso = this.letras(camilo.x, 92, 'bzzz bzzz', 9, '#ffffff').setDepth(50).setBackgroundColor('#000000aa').setPadding(3, 1, 3, 1);
    await this.esperar(900);
    aviso.destroy();
    const enLaMano = this.add.rectangle(camilo.x - 18, 164, 9, 15, 0x0b0a10).setStrokeStyle(1, 0x9fd8ff).setDepth(33);
    sonar('interruptor');
    await this.esperar(800);

    const sombra = this.add.rectangle(0, 0, ANCHO, ALTO, 0x000000, 0.65).setOrigin(0).setDepth(65);
    const cel = crearCelular(this);
    const { x, y } = cel;
    cel.setPosition(enLaMano.x, enLaMano.y).setScale(0.08);
    this.tweens.add({ targets: cel, x, y, scale: 1, duration: 450, ease: 'Back.easeOut' });
    await this.esperar(900);
    ponerMensaje(this, cel, 'Holaaaaaaaa chicos, necesito ayuda.');
    sonar('sms');
    await this.esperar(600);
    await this.esperarEnter('camilo', 330); // el aviso va a un lado, para no tapar el celular
    ponerMensaje(this, cel, 'Ya les mando mi ubicación.');
    sonar('sms');
    await this.esperar(600);
    await this.esperarEnter('camilo', 330);
    ponerMapa(this, cel); // Soto manda su ubicación
    sonar('sms');
    await this.esperar(600);
    await this.esperarEnter('camilo', 330);

    this.tweens.add({ targets: cel, x: enLaMano.x, y: enLaMano.y, scale: 0.08, duration: 300, onComplete: () => cel.destroy() });
    await this.esperar(320);
    sombra.destroy();
    enLaMano.destroy();
  }

  // Terminan de comer, se paran, ven el MIO por la ventana y salen por él.
  async irsePorElMio() {
    const { mariana, camilo } = this.quien;
    for (const nombre of ['mariana', 'camilo']) {
      if (this.pollo[nombre].active) this.pollo[nombre].destroy();
      this.tweens.killTweensOf(this.quien[nombre]);
      this.piernas[nombre].destroy();
      this.quien[nombre].setCrop().setY(PISO);
    }
    sonar('paso');
    this.alturaGlobo = PISO - 104;
    await this.esperar(500);
    this.caminar('camilo', 310, 1600);
    this.caminar('mariana', 230, 1600);
    await this.esperar(1800);
    mariana.setFlipX(true); // se miran
    camilo.setFlipX(false);
    await this.charlar(CHARLA_MIO.slice(0, 1));
    const ventana = this.ventanaConElMio();
    mariana.setFlipX(false); // voltean a mirar por la ventana
    await this.charlar(CHARLA_MIO.slice(1, 3));
    mariana.setFlipX(true);
    await this.charlar(CHARLA_MIO.slice(3));
    this.tweens.add({ targets: ventana, alpha: 0, duration: 400, onComplete: () => ventana.destroy() });
    this.caminar('mariana', ANCHO + 40, 1800);
    this.caminar('camilo', ANCHO + 60, 1400);
    await this.esperar(1900);
  }

  // Una ventana que deja ver la calle: el bus azul del MIO rodeado de zombis.
  ventanaConElMio() {
    const g = this.add.graphics();
    g.fillStyle(0x17121c).fillRect(12, 16, 176, 100);
    g.fillStyle(0xe8a060).fillRect(16, 20, 168, 62); // cielo
    g.fillStyle(0x5a3a48);
    for (const [x, y, w] of [[18, 46, 24], [48, 58, 18], [140, 40, 22], [166, 56, 16]]) g.fillRect(x, y, w, 82 - y);
    g.fillStyle(0x45424e).fillRect(16, 82, 168, 30); // calle
    g.fillStyle(0xf2d04a);
    for (let x = 22; x < 180; x += 24) g.fillRect(x, 106, 12, 2);
    // El bus.
    g.fillStyle(0x17121c).fillRoundedRect(36, 45, 130, 52, 7);
    g.fillStyle(0x1f5fb8).fillRoundedRect(38, 47, 126, 48, 6);
    g.fillStyle(0xf4f6fa).fillRect(38, 76, 126, 4);
    for (let x = 44; x < 140; x += 19) g.fillStyle(0xbfe0f5).fillRect(x, 53, 15, 18);
    g.fillStyle(0xbfe0f5).fillRect(144, 53, 16, 28); // vidrio del conductor
    g.fillStyle(0x17121c).fillCircle(60, 96, 9).fillCircle(142, 96, 9);
    g.fillStyle(0x9a9aa6).fillCircle(60, 96, 4).fillCircle(142, 96, 4);
    const piezas = [g, this.letras(100, 87, 'MIO', 9, '#ffffff')];
    // Zombis asomados por las ventanas del bus y alrededor.
    for (const [clave, x] of [['zombi', 51], ['zombi_chica', 89], ['zombi_balde', 127]]) {
      piezas.push(this.add.sprite(x, 72, clave, 1).setOrigin(0.5, 0).setCrop(0, 0, 34, 20).setScale(0.8).setY(54).setOrigin(0.5, 0));
    }
    for (const [clave, x, mira] of [['zombi_balde', 28, true], ['zombi', 174, false]]) {
      const z = this.add.sprite(x, 112, clave, 2).setOrigin(0.5, 1).setScale(0.9).setFlipX(mira);
      this.tweens.add({ targets: z, x: x + (mira ? 7 : -7), duration: 900, yoyo: true, repeat: -1 });
      piezas.push(z);
    }
    g.lineStyle(3, 0x6b3a22).strokeRect(14, 18, 172, 96); // el marco
    const ventana = this.add.container(0, 0, piezas).setDepth(12).setAlpha(0);
    this.tweens.add({ targets: ventana, alpha: 1, duration: 500 });
    sonar('quejido');
    return ventana;
  }

  // La mímica de comer: la presa sube de la mesa a la boca y vuelve a bajar.
  comer(nombre, espera) {
    const s = this.quien[nombre];
    const dir = nombre === 'mariana' ? 1 : -1; // hacia dónde mira
    const g = this.add.graphics();
    g.fillStyle(0x17121c).fillCircle(0, 0, 6).fillRect(-dir * 9 - 3, 1, 6, 5);
    g.fillStyle(0xc9822a).fillCircle(0, 0, 5);
    g.fillStyle(0xe5a344).fillCircle(-1, -2, 2);
    g.fillStyle(0xf4f1ea).fillRect(-dir * 9 - 2, 2, 4, 3);
    g.fillStyle(0xf6c9a0).fillRect(-dir * 5 - 3, 2, 7, 6); // la mano
    g.setPosition(s.x + dir * 27, 171).setDepth(32);
    this.pollo[nombre] = g;
    this.tweens.add({
      targets: g,
      x: s.x + dir * 17,
      y: 151,
      delay: espera,
      duration: 380,
      hold: 320,
      yoyo: true,
      repeat: -1,
      repeatDelay: 500,
      onYoyo: () => { // le da un mordisco y mastica
        sonar('mordisco');
        this.tweens.add({ targets: s, y: s.y + 2, duration: 80, yoyo: true, repeat: 1 });
      },
    });
  }

  // Camilo se para, va por la gaseosa y vuelve a sentarse.
  async traerGaseosa() {
    const s = this.quien.camilo;
    this.pollo.camilo.destroy();
    this.tweens.killTweensOf(s);
    this.piernas.camilo.destroy();
    s.setCrop().setPosition(s.x, PISO);
    this.caminar('camilo', GASEOSAS_X, 1100);
    await this.esperar(1300);
    sonar('gaseosa');
    await this.esperar(950);
    const vaso = this.add.graphics().setDepth(32);
    vaso.fillStyle(0x17121c).fillRect(-5, -8, 10, 16);
    vaso.fillStyle(0xd32f2f).fillRect(-4, -7, 8, 14);
    vaso.fillStyle(0xf4f1ea).fillRect(-4, -2, 8, 3).fillRect(1, -14, 2, 7);
    vaso.setPosition(s.x - 14, 178);
    this.caminar('camilo', MESA_X + 50, 1100);
    this.tweens.add({ targets: vaso, x: MESA_X + 36, duration: 1100 });
    await this.esperar(1250);
    sonar('recoger');
    this.tweens.add({ targets: vaso, x: MESA_X - 22, y: 169, duration: 350, onComplete: () => vaso.destroy() });
    this.sentar('camilo');
    this.comer('camilo', 300);
    await this.esperar(600);
  }

  decir(nombre, texto) {
    if (this.globo) this.globo.destroy();
    sonar('voz');
    this.globo = globoPixel(this, texto);
    const x = Phaser.Math.Clamp(this.quien[nombre].x, 10, ANCHO - this.globo.width * GLOBO - 4);
    this.globo.setPosition(x, this.alturaGlobo).setScale(0).setDepth(50);
    this.tweens.add({ targets: this.globo, scale: GLOBO, duration: 220, ease: 'Back.easeOut' });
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

  sentarse() {
    this.sentar('mariana');
    this.sentar('camilo');
    this.alturaGlobo = PISO - 116; // sentados, la cabeza queda un poco más arriba
    sonar('paso');
  }

  // Sentado se ve de la cintura para arriba, y las piernas se dibujan dobladas.
  sentar(nombre) {
    const [lado, pantalon] = nombre === 'mariana' ? [-1, 0x2f4f78] : [1, 0x35553a];
    const s = this.quien[nombre];
    const x = MESA_X + lado * 50;
    const rodilla = x - lado * 22;
    s.stop().setFrame(0).setCrop(0, 0, 32, 25).setPosition(x, 209).setFlipX(lado < 0);
    const g = this.add.graphics().setDepth(25);
    g.fillStyle(0x17121c).fillRect(Math.min(x, rodilla) - 5, 184, Math.abs(rodilla - x) + 10, 12).fillRect(rodilla - 6, 190, 12, 27).fillRect(rodilla - 6 - (lado > 0 ? 5 : 0), 213, 17, 7);
    g.fillStyle(pantalon).fillRect(Math.min(x, rodilla) - 4, 185, Math.abs(rodilla - x) + 8, 10).fillRect(rodilla - 5, 190, 10, 24);
    this.piernas[nombre] = g;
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
