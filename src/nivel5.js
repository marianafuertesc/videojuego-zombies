// Nivel 5: la abuela zombi, en el pasillo del piso 7 (del ascensor al apartamento).
// Tiene tres poderes: el mango rotador (dispara balas), el apagón (hay que buscarla con la
// linterna) y el rosario (se defiende con él, y si reza se cura).
// Mariana: A / D, W saltar, F disparar, S recargar. Camilo: ← →, ↑, Shift, ↓.
import Phaser from 'phaser';
import { MARIANA } from './modo.js';
import { sonar } from './sonidos.js';
import { globoPixel } from './globo-pixel.js';

// Este nivel se ve un poco más alejado (480 × 270) para que quepa todo el pasillo de una.
const ANCHO = 480;
const GLOBO = 0.95; // tamaño de los globos de texto (más grandes que en los otros niveles)
const ALTO = 270;
const ZOOM = 2.5;
const ARRIBA = ALTO - 225; // lo que se ve de más por encima
const PISO = 196; // donde pisan
const PUERTA_X = 444; // puerta del apartamento
const ALCANCE = 46; // si están así de cerca, les da una patada
const DEMO = new URLSearchParams(window.location.search).has('demo');

// La Desert Eagle: pocas balas, dispara despacio y recargar toma tiempo.
const CARGADOR = 7;
const CADENCIA = 650; // ms entre disparo y disparo
const RECARGA = 2200; // ms
const VIDA_ABUELA = 100;
const GOLPES = 4; // lo que aguanta cada uno antes de perder una vida
const ESCALA = 3.8; // tamaño de ustedes
const ESCALA_ABUELA = 0.47;

const MANDOS = {
  mariana: { izq: 'A', der: 'D', salto: 'W', fuego: 'F', recarga: 'S' },
  camilo: { izq: 'LEFT', der: 'RIGHT', salto: 'UP', fuego: 'SHIFT', recarga: 'DOWN' },
};

const CHARLA = [
  ['camilo', '¿Mamita...?'],
  ['abuela', '¡Camiloooo! ¿Estas son horas de llegar?'],
  ['mariana', 'Amor... tu abuela está verde.'],
  ['abuela', '¿Y Mariana ya comió?'],
  ['camilo', 'Mi mamita es un zombi. Ahora sí encontró su verdadera forma.'],
  ['mariana', '¡Ay no, Camilo, no digas eso! O sea, sí... pero no lo digas.'],
];

// Lo que hablan después de ganarle.
const DESPEDIDA = [
  ['camilo', 'Uy amor, por fin derrotamos a mi mamita. ¿Quién diría que tendría tanta energía?'],
  ['mariana', 'Uy amor, sí, ¿esa señora qué come?'],
  ['camilo', 'Ni idea... tengo un hambre.'],
  ['mariana', 'Uy, yo también, hoy no almorcé.'],
  ['camilo', 'Yo no desayuné ni almorcé. Estoy sobreviviendo en galletas de limón.'],
  ['mariana', '¿Y si vamos a KFC?'],
  ['camilo', 'Uy sí, ¡aguanta!'],
];

// El orden en que usa sus poderes (entre uno y otro camina hacia ustedes).
const PODERES = ['mango', 'rezo', 'mango', 'rosario', 'apagon', 'rezo'];

export default class EscenaNivel5 extends Phaser.Scene {
  constructor() {
    super('Nivel5');
  }

  preload() {
    for (const n of ['mariana', 'camilo']) {
      this.load.spritesheet(n, `assets/personajes/${n}_caminar.png`, { frameWidth: 32, frameHeight: 32 });
    }
    this.load.spritesheet('abuela', 'assets/personajes/abuela.png', { frameWidth: 248, frameHeight: 265 });
  }

  create(datos) {
    this.cameras.main.setOrigin(0, 0).setZoom(ZOOM).setScroll(0, -ARRIBA).fadeIn(600, 0, 0, 0);
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.teclas = this.input.keyboard.addKeys({ A: K.A, D: K.D, W: K.W, S: K.S, F: K.F, LEFT: K.LEFT, RIGHT: K.RIGHT, UP: K.UP, DOWN: K.DOWN, SHIFT: K.SHIFT, ENTER: K.ENTER });
    this.textures.get('abuela').setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.crearTexturas();
    this.pasillo();

    this.vidas = 3;
    this.balas = []; // las de ustedes
    this.balasAbuela = [];
    this.globo = null;
    this.quien = {};
    for (const [nombre, x] of [['mariana', 118], ['camilo', 76]]) {
      const clave = 'n5-camina-' + nombre;
      if (!this.anims.exists(clave)) {
        this.anims.create({ key: clave, frames: this.anims.generateFrameNumbers(nombre, { start: 0, end: 3 }), frameRate: 9, repeat: -1 });
      }
      const s = this.add.sprite(x, PISO, nombre, 0).setOrigin(0.5, 30 / 32).setScale(ESCALA).setDepth(30).setFlipX(true);
      const arma = this.add.image(x + 21, PISO - 30, 'eagle').setScale(1.5).setDepth(31); // en la mano
      this.quien[nombre] = { nombre, s, arma, dir: 1, vy: 0, golpes: GOLPES, inmune: 0, balas: CARGADOR, listo: 0, recargando: 0 };
    }
    this.jefe = { vida: VIDA_ABUELA, estado: 'espera', hasta: 0, turno: 0, dir: -1, golpeada: 0 };
    this.abuela = this.add.sprite(PUERTA_X, PISO, 'abuela', 0).setOrigin(0.5, 1).setScale(ESCALA_ABUELA).setDepth(20).setFlipX(true);
    this.efectos = this.add.graphics().setDepth(40);

    // La oscuridad del apagón.
    if (this.textures.exists('oscuro5')) this.textures.remove('oscuro5');
    this.lienzo = this.textures.createCanvas('oscuro5', ANCHO, ALTO);
    this.oscuro = this.add.image(0, 0, 'oscuro5').setOrigin(0).setDepth(500).setVisible(false).setScrollFactor(0);
    this.ojos = this.add.graphics().setDepth(510);

    this.marcador();
    this.salirDel701(() => {
      if (datos.sinCharla) this.empezarPelea();
      else this.charlar(CHARLA, () => this.empezarPelea());
    });
  }

  // La abuela abre la puerta de su apartamento y sale.
  salirDel701(despues) {
    this.fase = 'saliendo';
    this.abuela.setAlpha(0).setDepth(4);
    this.time.delayedCall(700, () => {
      this.abrirPuerta(true);
      sonar('gigante');
      this.tweens.add({ targets: this.abuela, alpha: 1, duration: 500 });
      this.time.delayedCall(600, () => {
        this.tweens.add({
          targets: this.abuela,
          x: PUERTA_X - 74,
          duration: 1100,
          onUpdate: () => this.abuela.setFrame([1, 2, 1, 0][Math.floor(this.time.now / 220) % 4]),
          onComplete: () => {
            this.abuela.setFrame(0).setDepth(20);
            this.abrirPuerta(false);
            despues();
          },
        });
      });
    });
  }

  crearTexturas() {
    if (this.textures.exists('eagle')) return;
    const c = this.textures.createCanvas('eagle', 16, 10);
    const g = c.getContext();
    g.fillStyle = '#17121c';
    g.fillRect(0, 0, 16, 5);
    g.fillRect(2, 4, 6, 6);
    g.fillStyle = '#c9ced8';
    g.fillRect(1, 1, 14, 2);
    g.fillStyle = '#8b919e';
    g.fillRect(1, 3, 11, 1);
    g.fillStyle = '#5a3d2b';
    g.fillRect(3, 5, 4, 4);
    c.refresh();
  }

  letras(x, y, texto, tam, color) {
    return this.add.text(x, y, texto, { fontFamily: 'monospace', fontSize: `${tam}px`, color, resolution: ZOOM, align: 'center' }).setOrigin(0.5);
  }

  // --- El pasillo del piso 7 ---------------------------------------------------------------
  pasillo() {
    const g = this.add.graphics();
    g.fillStyle(0xd9d9de).fillRect(0, -ARRIBA, ANCHO, ARRIBA + 20); // techo
    g.fillStyle(0xf4f3ef).fillRect(0, 20, ANCHO, 156); // paredes blancas
    g.fillStyle(0xc9b08a).fillRect(0, 176, ANCHO, 49); // piso beige
    g.fillStyle(0xb39a74).fillRect(0, 174, ANCHO, 4);
    g.lineStyle(1, 0xb8a07c);
    for (let x = 0; x < ANCHO + 40; x += 40) g.lineBetween(x + 16, 178, x, 225);
    g.lineBetween(0, 202, ANCHO, 202);
    for (const x of [60, 220, 380]) {
      g.fillStyle(0xfff6c8).fillRect(x, 16, 40, 5);
      g.fillStyle(0xfff6c8, 0.18).fillTriangle(x + 4, 21, x + 36, 21, x + 20, 80);
    }
    // El ascensor por donde llegaron.
    g.fillStyle(0x6b6f78).fillRect(0, 46, 52, 132);
    g.fillStyle(0x9aa0ab).fillRect(4, 52, 44, 124);
    g.lineStyle(1, 0x6b6f78).lineBetween(26, 52, 26, 176);
    this.letras(26, 37, '7', 9, '#3a3a44');
    // El balcón: da a un espacio entre el edificio (solo se ve la pared de al frente).
    g.fillStyle(0x8d8a84).fillRect(166, 30, 148, 146);
    g.fillStyle(0x2c3350).fillRect(170, 34, 140, 142);
    g.fillStyle(0xc9b9a8).fillRect(180, 34, 120, 142);
    g.fillStyle(0x2a2d36).fillRect(170, 128, 140, 4); // la baranda
    for (let x = 174; x < 310; x += 10) g.fillRect(x, 132, 2, 44);
    // La puerta del apartamento.
    g.fillStyle(0x8d8a84).fillRect(PUERTA_X - 32, 42, 64, 136);
    g.fillStyle(0x17121c).fillRect(PUERTA_X - 29, 45, 58, 131); // adentro
    this.puerta = this.add.rectangle(PUERTA_X - 29, 45, 58, 131, 0xa9764c).setOrigin(0).setStrokeStyle(1, 0x8c5f3b).setDepth(2);
    this.chapa = this.add.circle(PUERTA_X + 19, 116, 3, 0xe8c45a).setDepth(3);
    this.letras(PUERTA_X, 33, '701', 10, '#3a3a44');
  }

  // --- Lo que dicen ------------------------------------------------------------------------
  decir(quien, texto, ms = 2800) {
    if (this.globo) this.globo.destroy();
    const s = quien === 'abuela' ? this.abuela : this.quien[quien].s;
    sonar(quien === 'abuela' ? 'gigante' : 'voz');
    const y = quien === 'abuela' ? PISO - 128 : PISO - 112;
    this.globo = globoPixel(this, texto);
    // El pico está a la izquierda del globo: que el resto no se salga de la pantalla.
    const x = Phaser.Math.Clamp(s.x, 10, ANCHO - (this.globo.width - 11) * GLOBO - 3);
    this.globo.setPosition(x, y).setScale(0).setDepth(620);
    this.tweens.add({ targets: this.globo, scale: GLOBO, duration: 200, ease: 'Back.easeOut' });
    this.finGlobo = this.time.now + ms;
  }

  // Una conversación: cada frase dura unos segundos (Enter la adelanta).
  charlar(frases, despues) {
    this.fase = 'charla';
    this.pendientes = [...frases];
    this.despues = despues;
    this.finGlobo = this.time.now + 900;
  }

  seguirCharla() {
    if (this.time.now < this.finGlobo && !Phaser.Input.Keyboard.JustDown(this.teclas.ENTER)) return;
    if (this.pendientes.length) {
      this.decir(...this.pendientes.shift(), 3200);
      return;
    }
    if (this.globo) this.globo.destroy();
    this.globo = null;
    const d = this.despues;
    this.despues = null;
    if (d) d();
  }

  // --- El marcador -------------------------------------------------------------------------
  marcador() {
    this.barra = this.add.graphics().setDepth(600).setScrollFactor(0);
    this.textoJefe = this.letras(ANCHO / 2, 30, 'LA ABUELA', 7, '#3a1016').setDepth(601).setScrollFactor(0);
    this.textos = {
      mariana: this.add.text(6, ALTO - 20, '', { fontFamily: 'monospace', fontSize: '7px', color: '#2a1a1a', resolution: ZOOM }).setDepth(601).setScrollFactor(0),
      camilo: this.add.text(ANCHO - 6, ALTO - 20, '', { fontFamily: 'monospace', fontSize: '7px', color: '#2a1a1a', resolution: ZOOM, align: 'right' }).setOrigin(1, 0).setDepth(601).setScrollFactor(0),
    };
    this.textoVidas = this.letras(ANCHO / 2, ALTO - 10, '', 8, '#8a1d24').setDepth(601).setScrollFactor(0);
  }

  pintarMarcador() {
    const g = this.barra;
    g.clear();
    g.fillStyle(0x17121c).fillRect(ANCHO / 2 - 102, 8, 204, 14);
    g.fillStyle(0x5a3a3a).fillRect(ANCHO / 2 - 100, 10, 200, 10);
    g.fillStyle(this.jefe.estado === 'rezo' ? 0x77dd77 : 0xd8323c).fillRect(ANCHO / 2 - 100, 10, (200 * this.jefe.vida) / VIDA_ABUELA, 10);
    for (const j of Object.values(this.quien)) {
      const arma = j.recargando ? 'RECARGANDO...' : '▮'.repeat(j.balas) + '▯'.repeat(CARGADOR - j.balas);
      const nombre = j.nombre === 'mariana' ? 'Mariana' : 'Camilo';
      this.textos[j.nombre].setText(`${nombre} ${'●'.repeat(j.golpes)}${'○'.repeat(GOLPES - j.golpes)}\n${arma}`);
    }
    this.textoVidas.setText('♥'.repeat(this.vidas));
  }

  empezarPelea() {
    this.fase = 'pelea';
    this.jefe.estado = 'camina';
    this.jefe.hasta = this.time.now + 2000;
    const aviso = this.letras(ANCHO / 2, 46, 'Mariana: A/D · W saltar · F disparar · S recargar\nCamilo: ← → · ↑ saltar · Shift disparar · ↓ recargar', 7, '#ffffff')
      .setDepth(605)
      .setScrollFactor(0)
      .setBackgroundColor('#000000aa')
      .setPadding(4, 2, 4, 2);
    this.time.delayedCall(6000, () => aviso.destroy());
  }

  // --- Ustedes -----------------------------------------------------------------------------
  // Qué está haciendo cada uno: con el teclado, o solo (modo demostración).
  ordenes(j) {
    // En ?mariana, Camilo pelea solo.
    if (!DEMO && !(MARIANA && j.nombre === 'camilo')) {
      const t = this.teclas;
      const m = MANDOS[j.nombre];
      return {
        dir: (t[m.der].isDown ? 1 : 0) - (t[m.izq].isDown ? 1 : 0),
        salto: t[m.salto].isDown,
        fuego: t[m.fuego].isDown,
        recarga: t[m.recarga].isDown,
        mira: 0,
      };
    }
    const lejos = this.abuela.x - j.s.x;
    const hacia = Math.sign(lejos) || 1;
    let dir = 0;
    if (Math.abs(lejos) < 90) dir = -hacia;
    else if (Math.abs(lejos) > 190) dir = hacia;
    if ((j.s.x < 30 && dir < 0) || (j.s.x > ANCHO - 30 && dir > 0)) dir = -dir;
    const peligro = this.balasAbuela.some((b) => Math.abs(b.x - j.s.x) < 42 && Math.sign(j.s.x - b.x) === Math.sign(b.vx));
    return { dir, salto: peligro, fuego: true, recarga: false, mira: hacia };
  }

  moverJugadores(tiempo, dt) {
    for (const j of Object.values(this.quien)) {
      const o = this.ordenes(j);
      const s = j.s;
      if (o.dir) {
        j.dir = o.dir;
        s.x = Phaser.Math.Clamp(s.x + o.dir * 95 * dt, 16, ANCHO - 16);
      }
      if (o.mira) j.dir = o.mira;
      if (o.salto && s.y >= PISO) {
        j.vy = -300;
        sonar('salto');
      }
      j.vy += 560 * dt;
      s.y = Math.min(PISO, s.y + j.vy * dt);
      if (s.y >= PISO) j.vy = 0;

      s.setFlipX(j.dir > 0); // el dibujo mira a la izquierda
      if (o.dir && s.y >= PISO) {
        s.play('n5-camina-' + j.nombre, true);
        sonar('paso', 270);
      } else s.stop().setFrame(o.dir ? 1 : 0);
      s.setAlpha(tiempo < j.inmune && Math.floor(tiempo / 80) % 2 ? 0.35 : 1);
      j.arma.setPosition(s.x + j.dir * 21, s.y - 30 + (j.recargando ? 8 : 0)).setFlipX(j.dir < 0).setAngle(j.recargando ? j.dir * 50 : 0);

      // La pistola.
      if (j.recargando) {
        if (tiempo >= j.recargando) {
          j.recargando = 0;
          j.balas = CARGADOR;
          sonar('recoger');
        }
      } else if ((o.recarga && j.balas < CARGADOR) || j.balas === 0) {
        j.recargando = tiempo + RECARGA;
        sonar('interruptor');
      } else if (o.fuego && tiempo >= j.listo && this.fase === 'pelea') {
        j.listo = tiempo + CADENCIA;
        j.balas--;
        sonar('disparo');
        const b = this.add.rectangle(s.x + j.dir * 33, s.y - 32, 8, 3, 0xffd54a).setStrokeStyle(1, 0x7a4a10).setDepth(35);
        b.vx = j.dir * 340;
        this.balas.push(b);
        const fogonazo = this.add.circle(s.x + j.dir * 35, s.y - 32, 6, 0xffb52e).setDepth(36);
        this.time.delayedCall(60, () => fogonazo.destroy());
      }
    }
  }

  herirJugador(j, desdeX) {
    if (MARIANA) return;
    if (this.time.now < j.inmune || this.fase !== 'pelea') return;
    j.inmune = this.time.now + 1300;
    j.golpes--;
    j.s.x = Phaser.Math.Clamp(j.s.x + (j.s.x < desdeX ? -18 : 18), 16, ANCHO - 16);
    sonar('dano');
    this.cameras.main.shake(100, 0.005);
    if (j.golpes > 0) return;
    this.vidas--;
    sonar('caida');
    if (this.vidas <= 0) {
      this.fase = 'perdieron';
      this.letras(ANCHO / 2, ALTO / 2, 'La abuela ganó...\n¡Otra vez!', 14, '#ffffff').setDepth(700).setScrollFactor(0).setBackgroundColor('#000000cc').setPadding(12, 8, 12, 8);
      this.time.delayedCall(2500, () => this.scene.restart({ sinCharla: true }));
      return;
    }
    for (const p of Object.values(this.quien)) {
      p.golpes = GOLPES;
      p.inmune = this.time.now + 2000;
    }
  }

  // --- La abuela ---------------------------------------------------------------------------
  cambiar(estado, ms) {
    const j = this.jefe;
    j.estado = estado;
    j.inicio = this.time.now;
    j.hasta = this.time.now + ms;
    j.proxima = 0;
    j.golpeada = 0;
    j.patada = 0;
    j.pego = false;
  }

  siguientePoder() {
    const j = this.jefe;
    const poder = PODERES[j.turno++ % PODERES.length];
    if (poder === 'mango') {
      this.cambiar('mango', 4200);
      this.decir('abuela', 'Uy, siento el mango rotador como flojo...', 2200);
    } else if (poder === 'rosario') {
      this.cambiar('rosario', 4000);
      this.decir('abuela', '¡A mí me protege mi rosario!', 2000);
    } else if (poder === 'rezo') {
      this.cambiar('rezo', 4500);
      this.decir('abuela', 'Dios te salve, María...', 2200);
    } else {
      this.cambiar('apagon', 10000);
      this.apagar(true);
    }
  }

  apagar(si) {
    this.oscuro.setVisible(si);
    this.ojos.clear();
    sonar('interruptor');
    if (!si) return;
    // Aparece en la oscuridad cerquita de uno de ustedes.
    const presa = Phaser.Math.RND.pick(Object.values(this.quien)).s.x;
    const lado = presa > ANCHO / 2 ? -1 : 1;
    this.abuela.x = Phaser.Math.Clamp(presa + lado * 120, 40, ANCHO - 30);
    // Esto lo dice el juego, no un personaje.
    const aviso = this.letras(ANCHO / 2, 62, '¡SE FUE LA LUZ!\nSe nota que estamos en Bochalema.', 11, '#ffd54a')
      .setDepth(615)
      .setBackgroundColor('#000000cc')
      .setPadding(8, 4, 8, 4);
    this.time.delayedCall(3000, () => aviso.destroy());
    if (this.globo) this.globo.destroy();
    this.globo = null;
  }

  cercano() {
    const [a, b] = Object.values(this.quien);
    return Math.abs(a.s.x - this.abuela.x) < Math.abs(b.s.x - this.abuela.x) ? a : b;
  }

  moverAbuela(tiempo, dt) {
    const j = this.jefe;
    const a = this.abuela;
    const furia = j.vida < VIDA_ABUELA / 2 ? 1.35 : 1;
    const objetivo = this.cercano();
    const mirar = () => (j.dir = Math.sign(objetivo.s.x - a.x) || j.dir);
    this.efectos.clear();
    a.y = PISO;

    if (j.estado === 'camina') {
      mirar();
      // Se les acerca despacio; cuando ya está al lado, les da una patada.
      const cerca = Math.abs(objetivo.s.x - a.x) < ALCANCE - 8;
      if (!cerca) a.x += j.dir * 22 * furia * dt;
      a.setFrame(cerca ? 0 : [1, 2, 1, 0][Math.floor(tiempo / 260) % 4]);
      if (tiempo > j.hasta) this.siguientePoder();
    } else if (j.estado === 'mango') {
      const t = tiempo - j.inicio;
      if (t < 1100) {
        mirar();
        a.setFrame(4 + (Math.floor(tiempo / 130) % 4)); // va cogiendo vuelo
      } else {
        // El brazo como una turbina.
        a.setFrame(4 + (Math.floor(tiempo / 35) % 4));
        const hx = a.x - j.dir * 5;
        const hy = PISO - 64;
        for (let i = 0; i < 4; i++) {
          const giro = tiempo / 45 + (i * Math.PI) / 2;
          this.efectos.lineStyle(3, i % 2 ? 0xbfe8b0 : 0xffffff, 0.8).beginPath();
          this.efectos.arc(hx, hy, 30 + (i % 2) * 5, giro, giro + 1).strokePath();
        }
        if (tiempo > j.proxima) {
          j.proxima = tiempo + 230 / furia;
          j.tiro = (j.tiro || 0) + 1;
          const alto = j.tiro % 2 ? 18 : 38;
          const b = this.add.ellipse(a.x + j.dir * 30, PISO - alto, 9, 6, 0x9dff6a).setStrokeStyle(1, 0x1d4a20).setDepth(35);
          b.vx = j.dir * 135 * furia;
          this.balasAbuela.push(b);
          sonar('lanzar');
          if (j.tiro % 6 === 0) mirar();
        }
      }
      if (tiempo > j.hasta) this.cambiar('mareada', 1800);
    } else if (j.estado === 'mareada') {
      a.setFrame(0);
      for (let i = 0; i < 3; i++) {
        const giro = tiempo / 160 + i * 2.1;
        this.efectos.fillStyle(0xffd54a).fillCircle(a.x + Math.cos(giro) * 16, PISO - 123 + Math.sin(giro) * 5, 2.5);
      }
      if (tiempo > j.hasta) this.cambiar('camina', 1600);
    } else if (j.estado === 'rosario') {
      mirar();
      a.setFrame([9, 10, 11, 10][Math.floor(tiempo / 160) % 4]);
      a.x += j.dir * 16 * furia * dt;
      // El escudo del rosario: las balas de frente rebotan. Por la espalda sí le entran.
      this.efectos.lineStyle(3, 0xffd54a, 0.9).beginPath();
      const centro = j.dir > 0 ? 0 : Math.PI;
      this.efectos.arc(a.x, PISO - 58, 56 + Math.sin(tiempo / 90) * 2, centro - 1.1, centro + 1.1).strokePath();
      for (let i = -3; i <= 3; i++) this.efectos.fillStyle(0x8c5f3b).fillCircle(a.x + Math.cos(centro + i * 0.3) * 56, PISO - 58 + Math.sin(centro + i * 0.3) * 56, 3.5);
      if (tiempo > j.hasta) this.cambiar('camina', 1600);
    } else if (j.estado === 'rezo') {
      a.setFrame(8);
      // Mientras reza se va curando. Tres tiros la interrumpen.
      if (tiempo > j.proxima) {
        j.proxima = tiempo + 450;
        if (j.vida < VIDA_ABUELA) {
          j.vida = Math.min(VIDA_ABUELA, j.vida + 1);
          const mas = this.letras(a.x + Phaser.Math.Between(-22, 22), PISO - 74, '+', 14, '#3fbf4a').setDepth(45);
          this.tweens.add({ targets: mas, y: mas.y - 30, alpha: 0, duration: 800, onComplete: () => mas.destroy() });
          sonar('bip');
        }
      }
      this.efectos.fillStyle(0xfff6c8, 0.35 + Math.sin(tiempo / 120) * 0.1).fillEllipse(a.x, PISO - 58, 86, 138);
      if (j.golpeada >= 3) {
        this.decir('abuela', '¡No me interrumpan el rosario!', 1800);
        this.cambiar('camina', 1500);
      } else if (tiempo > j.hasta) this.cambiar('camina', 1600);
    } else if (j.estado === 'apagon') {
      mirar();
      // En la oscuridad sí se les va encima, despacito.
      if (Math.abs(objetivo.s.x - a.x) > ALCANCE - 8) a.x += j.dir * 24 * furia * dt;
      a.setFrame([1, 2, 3, 2][Math.floor(tiempo / 260) % 4]);
      this.pintarOscuridad(tiempo);
      if (tiempo > j.hasta) {
        this.apagar(false);
        this.cambiar('camina', 1500);
      }
    }
    a.x = Phaser.Math.Clamp(a.x, 40, ANCHO - 30);
    a.setFlipX(j.dir < 0); // el dibujo mira a la derecha

    this.patear(tiempo, objetivo);
  }

  // La patada: se echa para atrás un momentico (aviso) y la lanza. Saltando se esquiva.
  patear(tiempo, objetivo) {
    const j = this.jefe;
    const a = this.abuela;
    const alLado = Math.abs(objetivo.s.x - a.x) < ALCANCE && objetivo.s.y > PISO - 45;
    if (alLado && j.estado !== 'mareada' && j.estado !== 'rezo' && tiempo > (j.proximaPatada || 0)) {
      j.proximaPatada = tiempo + 1600;
      j.patada = tiempo + 420;
      sonar('gigante');
    }
    a.angle = 0;
    if (!j.patada) return;
    a.setFrame(2); // la pierna adelante
    if (tiempo < j.patada) {
      a.angle = -j.dir * 10;
      return;
    }
    a.angle = -j.dir * 24;
    const x = a.x + j.dir * 34;
    this.efectos.lineStyle(4, 0xffffff, 0.9).beginPath();
    const centro = j.dir > 0 ? 0 : Math.PI;
    this.efectos.arc(a.x + j.dir * 8, PISO - 24, 34, centro - 0.8, centro + 0.5).strokePath();
    if (!j.pego) {
      j.pego = true;
      sonar('golpe');
      this.efectos.fillStyle(0xfff3b0).fillCircle(x, PISO - 22, 9);
      for (const p of Object.values(this.quien)) {
        const adelante = (p.s.x - a.x) * j.dir;
        if (adelante > -12 && adelante < ALCANCE + 10 && p.s.y > PISO - 45) this.herirJugador(p, a.x);
      }
    }
    if (tiempo > j.patada + 220) {
      j.patada = 0;
      j.pego = false;
      a.angle = 0;
    }
  }

  // Todo negro menos lo que alumbran las linternas y un poquito de luz del balcón.
  pintarOscuridad(tiempo) {
    const g = this.lienzo.getContext();
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, ANCHO, ALTO);
    g.fillStyle = 'rgba(4, 4, 14, 0.97)';
    g.fillRect(0, 0, ANCHO, ALTO);
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = 'rgba(0, 0, 0, 0.22)';
    g.fillRect(170, 34 + ARRIBA, 140, 142);
    for (const p of Object.values(this.quien)) {
      const x = p.s.x + p.dir * 21;
      const y = p.s.y - 32 + ARRIBA;
      const luz = g.createRadialGradient(x, y, 4, x, y, 170);
      luz.addColorStop(0, 'rgba(0,0,0,1)');
      luz.addColorStop(0.75, 'rgba(0,0,0,0.85)');
      luz.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = luz;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + p.dir * 170, y - 70);
      g.lineTo(x + p.dir * 170, y + 38);
      g.closePath();
      g.fill();
      g.fillStyle = 'rgba(0,0,0,0.75)';
      g.beginPath();
      g.arc(p.s.x, p.s.y - 46 + ARRIBA, 45, 0, Math.PI * 2);
      g.fill();
    }
    this.lienzo.refresh();
    // Los ojos brillan de a ratos: una pista para encontrarla.
    this.ojos.clear();
    if (tiempo % 1500 < 500) {
      const x = this.abuela.x + this.jefe.dir * 8;
      this.ojos.fillStyle(0xff3030).fillCircle(x - 6, PISO - 86, 2.4).fillCircle(x + 8, PISO - 86, 2.4);
    }
  }

  moverBalas(dt) {
    const j = this.jefe;
    const a = this.abuela;
    for (const b of [...this.balas]) {
      b.x += b.vx * dt;
      let fuera = b.x < -10 || b.x > ANCHO + 10;
      if (!fuera && this.fase === 'pelea' && Math.abs(b.x - a.x) < 24 && b.y > PISO - 116) {
        fuera = true;
        // Con el rosario solo le entran las balas que llegan por la espalda.
        if (j.estado === 'rosario' && Math.sign(b.vx) !== j.dir) {
          sonar('choque');
          const chispa = this.add.circle(b.x, b.y, 5, 0xfff3b0).setDepth(45);
          this.tweens.add({ targets: chispa, alpha: 0, scale: 2, duration: 200, onComplete: () => chispa.destroy() });
        } else this.herirAbuela();
      }
      if (fuera) {
        b.destroy();
        this.balas.splice(this.balas.indexOf(b), 1);
      }
    }
    for (const b of [...this.balasAbuela]) {
      b.x += b.vx * dt;
      let fuera = b.x < -10 || b.x > ANCHO + 10;
      for (const p of Object.values(this.quien)) {
        if (fuera || Math.abs(b.x - p.s.x) > 12 || b.y < p.s.y - 92 || b.y > p.s.y - 2) continue;
        fuera = true;
        this.herirJugador(p, a.x);
      }
      if (fuera) {
        b.destroy();
        this.balasAbuela.splice(this.balasAbuela.indexOf(b), 1);
      }
    }
  }

  herirAbuela() {
    const j = this.jefe;
    j.vida = Math.max(0, j.vida - 1); // 100 tiros para derrotarla
    j.golpeada++;
    sonar('quejido');
    this.abuela.setTint(0xff7777);
    this.time.delayedCall(90, () => this.abuela.clearTint());
    if (j.vida <= 0) this.derrotada();
  }

  // --- El final ----------------------------------------------------------------------------
  derrotada() {
    this.fase = 'final';
    this.oscuro.setVisible(false);
    this.ojos.clear();
    this.efectos.clear();
    for (const b of [...this.balas, ...this.balasAbuela]) b.destroy();
    this.balas = [];
    this.balasAbuela = [];
    if (this.globo) this.globo.destroy();
    this.globo = null;
    this.barra.setVisible(false);
    this.textoJefe.setVisible(false);
    this.textoVidas.setVisible(false);
    for (const t of Object.values(this.textos)) t.setVisible(false);
    sonar('jefeMuere');
    this.abuela.clearTint().setFrame(0).setOrigin(0.5, 0.9);
    this.abuela.y = PISO - 8;
    this.tweens.add({ targets: this.abuela, angle: -90 * this.jefe.dir, duration: 900, ease: 'Bounce.easeOut' });
    this.tweens.add({ targets: this.abuela, alpha: 0, delay: 1800, duration: 900 });
    for (const p of Object.values(this.quien)) {
      p.s.stop().setFrame(0).setAlpha(1);
      p.s.y = PISO;
      p.arma.setVisible(false);
    }
    this.time.delayedCall(2900, () => this.entrarAlApartamento());
  }

  caminar(nombre, x, despues) {
    const s = this.quien[nombre].s;
    s.setFlipX(x > s.x).play('n5-camina-' + nombre);
    this.tweens.add({ targets: s, x, duration: Math.abs(x - s.x) * 12 + 1, onUpdate: () => sonar('paso', 270), onComplete: () => {
      s.stop().setFrame(0);
      if (despues) despues();
    } });
  }

  abrirPuerta(abrir) {
    sonar('puerta');
    this.chapa.setVisible(!abrir);
    this.tweens.add({ targets: this.puerta, scaleX: abrir ? 0.12 : 1, duration: 400 });
  }

  // Camilo entra, Mariana espera afuera, y él sale con la maleta (municiones y ropa).
  entrarAlApartamento() {
    const camilo = this.quien.camilo.s;
    this.caminar('mariana', PUERTA_X - 110);
    this.caminar('camilo', PUERTA_X, () => {
      this.abrirPuerta(true);
      this.time.delayedCall(600, () => {
        this.tweens.add({ targets: camilo, alpha: 0, duration: 350 });
        this.time.delayedCall(700, () => this.abrirPuerta(false));
        this.time.delayedCall(3000, () => this.salirCamilo());
      });
    });
  }

  salirCamilo() {
    const camilo = this.quien.camilo.s;
    this.abrirPuerta(true);
    this.time.delayedCall(500, () => {
      this.tweens.add({ targets: camilo, alpha: 1, duration: 300 });
      // La maleta se ve solo esta vez: sale con ella, la muestra y la guarda.
      const maleta = this.add.container(camilo.x - 28, PISO - 17, [
        this.add.rectangle(0, -19, 14, 9).setStrokeStyle(2.5, 0x17121c),
        this.add.rectangle(0, 0, 36, 28, 0x7a4a2a).setStrokeStyle(1.5, 0x17121c),
        this.add.rectangle(0, -4, 36, 3, 0x4a2a18),
        this.add.rectangle(0, -4, 6, 7, 0xe8c45a),
      ]).setDepth(32);
      this.tweens.add({ targets: maleta, x: PUERTA_X - 74, duration: 640 });
      this.caminar('camilo', PUERTA_X - 46, () => {
        this.abrirPuerta(false);
        this.quien.mariana.s.setFlipX(true);
        const cartel = this.letras(maleta.x, PISO - 132, '¡Municiones y ropa!', 9, '#ffd54a').setDepth(610).setBackgroundColor('#000000cc').setPadding(4, 2, 4, 2);
        sonar('recoger');
        this.tweens.add({ targets: maleta, scale: 1.25, duration: 300, yoyo: true });
        this.time.delayedCall(2200, () => {
          this.tweens.add({ targets: [maleta, cartel], alpha: 0, duration: 500, onComplete: () => {
            maleta.destroy();
            cartel.destroy();
          } });
        });
        this.time.delayedCall(2800, () => this.charlar(DESPEDIDA, () => this.irALaVentana()));
      });
    });
  }

  // Los dos entran al apartamento: la tirolesa sale por la ventana.
  irALaVentana() {
    this.fase = 'ventana';
    this.abrirPuerta(true);
    for (const nombre of ['camilo', 'mariana']) {
      this.caminar(nombre, PUERTA_X, () => this.tweens.add({ targets: this.quien[nombre].s, alpha: 0, duration: 300 }));
    }
    this.time.delayedCall(2200, () => {
      const c = this.cameras.main;
      c.fadeOut(700, 0, 0, 0);
      c.once('camerafadeoutcomplete', () => this.scene.start('Tirolesa'));
    });
  }

  // --- Cada instante -----------------------------------------------------------------------
  update(tiempo, delta) {
    const dt = Math.min(delta, 50) / 1000;
    const ahora = this.time.now;
    if (this.fase === 'charla') {
      this.seguirCharla();
      return;
    }
    if (this.fase !== 'pelea') return;
    if (this.globo && ahora > this.finGlobo) {
      this.globo.destroy();
      this.globo = null;
    }
    this.moverJugadores(ahora, dt);
    this.moverAbuela(ahora, dt);
    this.moverBalas(dt);
    if (this.fase === 'pelea') this.pintarMarcador();
  }
}
