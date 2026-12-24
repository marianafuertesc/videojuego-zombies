import { sonar } from './sonidos.js';
import Phaser from 'phaser';
import { ponerBichos, ponerReja, decir } from './alcantarilla-extras.js';
import { escenaFinal } from './final-nivel2.js';
import { ANCHO_MUNDO, ALTO_MUNDO, CALLE, PISOS_Y, CHARCOS, pintarAlcantarilla } from './alcantarilla-arte.js';

// NIVEL 2: las alcantarillas. Se entra por una tapa en el campus, se baja piso por piso
// (derecha, izquierda, derecha) y se sale por la escalera que da al F.
//
// El Nivel 2 "hereda" del Nivel 1 (la clase Base, como en Java con `extends`): los jugadores,
// los zombis, el combate y las vidas son los mismos.

// Los tramos de piso donde se puede pisar: [desde x, hasta x, altura]. Los huecos entre
// tramos son los pozos para bajar y los charcos.
const TRAMOS = [
  [0, 420, CALLE], [460, 535, CALLE],
  [200, 2230, 470], [2270, 2340, 470],
  [60, 130, 690], [170, 800, 690], [860, 1500, 690], [1560, 2340, 690],
  [60, 600, 910], [660, 1100, 910], [1165, 1650, 910], [1710, 2340, 910],
];
const PAREDES = [
  [535, CALLE], [200, 470, 'izq'], [2340, 470],
  [60, 690, 'izq'], [2340, 690], [60, 910, 'izq'], [2340, 910],
];
const SALIDA_X = 2290;
const NOMBRES = ['El campus', 'Primer nivel: el desagüe', 'Segundo nivel: aguas radiactivas', 'El fondo: nido de ratas'];

// Solo en modo ?prueba: la tecla K salta directo a la escena final.
function PRUEBA_K(escena) {
  const k = escena.teclasPrueba && escena.teclasPrueba.K;
  if (!k || !Phaser.Input.Keyboard.JustDown(k)) return false;
  escena.terminando = true;
  for (const z of escena.zombies.getChildren()) z.body.enable = false;
  escena.terminarNivel();
  return true;
}

export default function crearNivel2(Base) {
  return class Nivel2 extends Base {
    constructor() {
      super('Nivel2');
    }

    preload() {
      super.preload();
      this.load.image('final', 'assets/niveles2/final.webp'); // fondo de la camioneta
    }

    create() {
      this.vidas = this.vidasInicial;
      this.zombiesEliminados = 0;
      this.muerto = false;
      this.terminando = false;
      this.enDialogo = false;
      this.sotoHablo = true; // Soto no está en este nivel
      this.tieneTarjeta = false;
      this.rejaAbierta = false;
      this.mundoAncho = ANCHO_MUNDO;
      this.mundoAlto = ALTO_MUNDO;
      this.pisoActual = null;
      this.avisoPiso = null;
      this.proximaQuemadura = new Map();

      this.crearTexturas();
      this.prepararTextos();
      this.crearAnimaciones();
      this.crearTexturasAlcantarilla();
      this.decorar();
      ponerBichos(this);

      this.physics.world.setBounds(0, 0, ANCHO_MUNDO, ALTO_MUNDO);
      this.cameras.main.setOrigin(0, 0).setZoom(3);
      this.construirPisos();
      this.reja2 = ponerReja(this, 440, CALLE); // la reja que tapa la bajada
      this.burbujas = [];
      this.charlaHecha = false;
      this.charlaAguasHecha = false;
      this.cola = [];
      this.jefe = null;

      this.zombies = this.physics.add.group();
      this.tarjetas = this.physics.add.group();
      this.physics.add.collider(this.zombies, this.plataformas);
      this.crearEnemigos();

      this.pistaLector = this.add.text(0, 0, '').setVisible(false); // (solo lo usa el Nivel 1)
      this.crearJugadores();
      this.jugadores.forEach((j, i) => {
        j.sprite.setPosition(150 + i * 40, CALLE - 42);
        j.arma = 'espada'; // las que les dio Soto
      });
      this.puntoCamara.setPosition(200, CALLE - 40);
      this.seguirCamara(1);
      this.crearMarcadores();
      this.setObjetivo('Bajen por la tapa abierta y crucen las alcantarillas hasta el F');
      const KC = Phaser.Input.Keyboard.KeyCodes;
      this.teclasAvanzar = [KC.ENTER, KC.SPACE].map((c) => this.input.keyboard.addKey(c));

      // La oscuridad: un velo negro con un círculo claro que sigue a los jugadores.
      this.velo = this.add.image(0, 0, 'velo').setScrollFactor(0).setDepth(8).setAlpha(0);
    }

    // --- Dibujos que se crean una sola vez -------------------------------------------
    lienzo(clave, ancho, alto, pintar) {
      if (this.textures.exists(clave)) return;
      const t = this.textures.createCanvas(clave, ancho, alto);
      pintar(t.getContext());
      t.refresh();
    }

    crearTexturasAlcantarilla() {
      this.lienzo('alcantarilla', ANCHO_MUNDO, ALTO_MUNDO, pintarAlcantarilla);

      this.lienzo('velo', 900, 520, (c) => {
        const g = c.createRadialGradient(450, 260, 70, 450, 260, 260);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,0.78)');
        c.fillStyle = g;
        c.fillRect(0, 0, 900, 520);
      });
      this.lienzo('brillo', 64, 64, (c) => {
        const g = c.createRadialGradient(32, 32, 2, 32, 32, 32);
        g.addColorStop(0, 'rgba(255,255,255,0.9)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, 64, 64);
      });

      const cosas = (clave, ancho, alto, cuadros) =>
        this.lienzo(clave, ancho, alto, (c) => {
          for (const [color, x, y, w, h] of cuadros) {
            c.fillStyle = color;
            c.fillRect(x, y, w, h);
          }
        });
      cosas('pato', 14, 11, [['#ffd83a', 2, 5, 11, 5], ['#ffd83a', 2, 1, 6, 6], ['#111', 4, 2, 1, 1], ['#f07a1f', 0, 3, 3, 2], ['#e0a820', 7, 7, 4, 2]]);
      cosas('botella', 16, 7, [['#6fd3c0', 3, 1, 11, 5], ['#c8fff2', 4, 2, 8, 1], ['#6fd3c0', 1, 2, 3, 3], ['#c23a2b', 0, 2, 2, 3]]);
      cosas('zapato', 13, 8, [['#8a3b2a', 1, 1, 6, 6], ['#8a3b2a', 6, 4, 6, 3], ['#eee', 1, 6, 11, 1], ['#eee', 3, 2, 3, 1]]);
      cosas('maletin', 15, 12, [['#2a4a9a', 1, 3, 13, 9], ['#3f68c8', 3, 5, 9, 4], ['#1a2c5c', 5, 0, 5, 2], ['#1a2c5c', 5, 1, 1, 3], ['#1a2c5c', 9, 1, 1, 3]]);
      cosas('hoja', 14, 8, [['#eee8d0', 1, 1, 12, 6], ['#666', 3, 2, 8, 1], ['#666', 3, 4, 6, 1], ['#c23a2b', 10, 4, 2, 2]]);

      // La rata: 2 cuadros de 24x12 que miran a la IZQUIERDA.
      if (!this.textures.exists('rata')) {
        const t = this.textures.createCanvas('rata', 48, 12);
        const c = t.getContext();
        const r = (color, x, y, w, h) => {
          c.fillStyle = color;
          c.fillRect(x, y, w, h);
        };
        for (const f of [0, 1]) {
          const o = f * 24;
          r('#1b1416', o + 5, 2, 12, 8);
          r('#6d5a5c', o + 6, 3, 10, 6); // cuerpo
          r('#8d777a', o + 7, 3, 8, 2);
          r('#6d5a5c', o + 2, 5, 5, 4); // cabeza
          r('#d98a8a', o + 1, 7, 2, 2); // nariz
          r('#d98a8a', o + 6, 1, 3, 3); // oreja
          r('#ff2a2a', o + 4, 5, 2, 2); // ojo rojo
          r('#d98a8a', o + 16, 7, 4, 1); // cola
          r('#d98a8a', o + 19, 6 - f, 4, 1);
          for (const x of f ? [5, 9, 15] : [7, 11, 13]) r('#d98a8a', o + x, 9, 2, 2);
        }
        t.add(0, 0, 0, 0, 24, 12);
        t.add(1, 0, 24, 0, 24, 12);
        t.refresh();
      }
      this.animacion({ key: 'rata-correr', frames: [{ key: 'rata', frame: 0 }, { key: 'rata', frame: 1 }], frameRate: 10, repeat: -1 });
    }

    // --- El escenario y lo que se mueve -----------------------------------------------
    decorar() {
      this.add.image(0, 0, 'alcantarilla').setOrigin(0).setDepth(-12);
      // Arriba: tu imagen del campus (con el andén justo donde pisan).
      this.textures.get('campus').setFilter(Phaser.Textures.FilterMode.LINEAR);
      this.add.image(0, 0, 'campus').setOrigin(0).setScale(1 / 3).setDepth(-11);
      const cielo = this.add.graphics().setDepth(-11);
      cielo.fillStyle(0x6fb4e8, 1).fillRect(535, 0, ANCHO_MUNDO - 535, 250);
      // Al lado de Wonka, un muro de ladrillo cierra el campus.
      cielo.fillStyle(0x9c4a2f, 1).fillRect(535, 70, 300, 180);
      cielo.fillStyle(0x7d3824, 1);
      for (let y = 70; y < 250; y += 8) cielo.fillRect(535, y, 300, 1);
      cielo.fillStyle(0xb9b2a6, 1).fillRect(535, 62, 300, 10);
      // El hueco de la bajada.
      // Por dentro se ve gris, como el andén, con el comienzo de la escalera.
      const pozo = this.add.graphics().setDepth(-9);
      pozo.fillStyle(0x4f5552, 1).fillRect(418, CALLE, 44, 66);
      pozo.fillStyle(0x7b837c, 1);
      for (let y = CALLE + 2; y < CALLE + 64; y += 13) pozo.fillRect(422, y, 36, 11);
      pozo.fillStyle(0xaab2a8, 1).fillRect(418, CALLE, 4, 66).fillRect(458, CALLE, 4, 66);
      pozo.fillStyle(0x111111, 1).fillRect(428, CALLE, 5, 66).fillRect(447, CALLE, 5, 66);
      pozo.fillStyle(0xb8772f, 1).fillRect(429, CALLE, 3, 66).fillRect(448, CALLE, 3, 66);
      for (let y = CALLE + 6; y < CALLE + 64; y += 11) {
        pozo.fillStyle(0x111111, 1).fillRect(431, y - 1, 18, 5);
        pozo.fillStyle(0xd9954a, 1).fillRect(432, y, 16, 3);
      }
      const flecha = this.add.text(440, CALLE - 60, '▼', { fontFamily: 'monospace', fontSize: '14px', color: '#ffd700' }).setOrigin(0.5);
      this.tweens.add({ targets: flecha, y: CALLE - 50, duration: 500, yoyo: true, repeat: -1 });

      const brillo = (x, y, color, escala, alfa) => {
        const b = this.add.image(x, y, 'brillo').setTint(color).setScale(escala).setAlpha(alfa).setDepth(-5);
        b.setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({ targets: b, alpha: alfa * 0.45, duration: Phaser.Math.Between(700, 1500), yoyo: true, repeat: -1 });
      };

      PISOS_Y.forEach((piso, n) => {
        const x0 = n === 0 ? 200 : 60;
        // Lámparas de emergencia.
        for (let x = x0 + 200; x < 2300; x += 260) {
          this.add.rectangle(x, piso - 122, 10, 6, 0xffcf6a).setDepth(-5);
          brillo(x, piso - 112, 0xffa83a, 2.2, 0.55);
        }
        // Luz verde de los barriles.
        for (let x = x0 + 392; x < 2220; x += 430) brillo(x, piso - 30, 0x6aff3a, 1.4, 0.7);
        // Cosas perdidas flotando en el canal.
        const basura = ['pato', 'botella', 'zapato', 'maletin', 'hoja'];
        for (let i = 0; i < 11; i++) {
          const x = x0 + 90 + i * 200 + Phaser.Math.Between(-40, 40);
          const o = this.add.image(x, piso + 26, basura[(i + n * 2) % basura.length]).setDepth(-4);
          this.tweens.add({ targets: o, y: piso + 30, angle: Phaser.Math.Between(-10, 10), duration: Phaser.Math.Between(700, 1200), yoyo: true, repeat: -1 });
          this.tweens.add({ targets: o, x: x + Phaser.Math.Between(20, 50), duration: Phaser.Math.Between(4000, 7000), yoyo: true, repeat: -1 });
        }
        // Goteras.
        for (let x = x0 + 130; x < 2300; x += 290) {
          const gota = this.add.rectangle(x, piso - 140, 2, 4, 0x9fe8ff).setDepth(-3);
          this.tweens.add({ targets: gota, y: piso - 2, duration: 650, ease: 'Quad.easeIn', repeat: -1, repeatDelay: Phaser.Math.Between(600, 2600) });
        }
      });

      // Burbujas y luz de los charcos radiactivos.
      for (const [a, b, piso] of CHARCOS) {
        brillo((a + b) / 2, piso + 8, 0x6aff3a, 2, 0.8);
        for (let i = 0; i < 4; i++) {
          const x = Phaser.Math.Between(a + 6, b - 6);
          const burbuja = this.add.circle(x, piso + 26, Phaser.Math.Between(2, 3), 0xc8ff6a).setDepth(-3);
          this.tweens.add({ targets: burbuja, y: piso + 4, alpha: 0, duration: Phaser.Math.Between(900, 1700), repeat: -1, delay: i * 300 });
        }
      }
      brillo(SALIDA_X, 752, 0xbfe8ff, 3, 0.8);
      this.add
        .text(SALIDA_X - 4, 722, 'SALIDA AL F', { fontFamily: 'monospace', fontSize: '9px', color: '#ffffff', backgroundColor: '#1b3a7a', padding: { x: 3, y: 1 } })
        .setOrigin(0.5)
        .setDepth(-2);
    }

    construirPisos() {
      this.plataformas = this.physics.add.staticGroup();
      this.escaleras = this.physics.add.staticGroup();
      this.rampas = [];
      const solido = (x, y, w, h) =>
        this.plataformas.create(x + w / 2, y + h / 2, 'bloque').setDisplaySize(w, h).setVisible(false).refreshBody();
      for (const [x0, x1, y] of TRAMOS) solido(x0, y, x1 - x0, 16);
      for (const [a, b, piso] of CHARCOS) solido(a, piso + 26, b - a, 14); // fondo del charco
      for (const [x, piso, lado] of PAREDES) solido(lado === 'izq' ? x - 12 : x, piso - 160, 12, 160);
      for (const [x, desde, hasta] of [[440, CALLE, 470], [2250, 470, 690], [150, 690, 910], [SALIDA_X, 750, 910]]) {
        for (let y = desde + 6; y < hasta; y += 16) this.escaleras.create(x, y, 'escalera').setVisible(false);
      }
    }

    // --- Enemigos ----------------------------------------------------------------------
    crearEnemigos() {
      const zombi = (x, piso, v) => this.crearZombie(piso * 4, (x - 90) * 4, (x + 90) * 4, v);
      zombi(900, 470, 'zombi_repartidor');
      zombi(1400, 470, 'zombi_pelirroja');
      zombi(1950, 470, 'zombi_triangulo');
      this.radiactivo(zombi(2050, 690, 'zombi'));
      zombi(1200, 690, 'zombi_cajero');
      zombi(1750, 910, 'zombi_rosa');
      this.radiactivo(zombi(450, 690, 'zombi_balde'));
      zombi(350, 910, 'zombi_abuelo');
      this.radiactivo(zombi(1400, 910, 'zombi'));
      for (const [x, piso] of [[700, 470], [1650, 470], [1750, 690], [350, 690], [850, 910], [950, 910], [1500, 910],
        // Más ratas, repartidas por los tres pisos de abajo.
        [1000, 470], [1250, 470], [1900, 470], [550, 690], [850, 690], [1450, 690], [1950, 690], [600, 910], [1150, 910], [1250, 910], [1650, 910]]) {
        this.crearRata(x, piso);
      }
      // Oleadas: al pasar por x salen más (crearZombie usa medidas multiplicadas por 4).
      this.oleadas = [
        { piso: 470, x: 1100, zombis: [[1500, 'zombi_castano'], [1560, 'zombi_calvo']] },
        { piso: 690, x: 1350, zombis: [[1050, 'zombi_triangulo'], [990, 'zombi_pelirroja']] },
        { piso: 910, x: 1300, zombis: [[1550, 'zombi_rosa'], [1600, 'zombi_cajero']] },
      ].map((o) => ({ piso: o.piso * 4, x: o.x * 4, zombis: o.zombis.map(([x, v]) => [x * 4, v]) }));
      this.crearRataGigante(2020, 910);
    }

    // Zombi radiactivo: verde, aguanta el doble.
    radiactivo(z) {
      z.setTint(0x8dff6a);
      z.salud = z.saludMax = 8;
    }

    // Rata: pequeña, rápida y débil (un golpe).
    crearRata(x, piso) {
      const r = this.zombies.create(x, piso - 14, 'rata', 0);
      r.setScale(2);
      r.body.setSize(16, 8).setOffset(3, 3);
      r.salud = r.saludMax = 1;
      r.danoAlJugador = 12;
      r.velocidad = 95;
      r.cuadroAtaque = r.cuadroHerido = 0;
      r.cuadrosDerrota = [0];
      r.animCaminar = 'rata-correr';
      r.minX = x - 80;
      r.maxX = x + 80;
      this.limitesDePiso(r, piso * 4, x * 4);
      r.dir = -1;
      r.muriendo = false;
      r.anims.play('rata-correr');
    }

    // La jefa del fondo: una rata enorme. Los puños no le hacen nada, la espada sí.
    crearRataGigante(x, piso) {
      const r = this.zombies.create(x, piso - 50, 'rata-jefa', 0);
      r.setScale(3);
      r.body.setSize(34, 20).setOffset(8, 7);
      r.salud = r.saludMax = 45; // unos 15 golpes de espada
      r.danoAlJugador = 25;
      r.velocidad = 50;
      r.esJefe = true;
      r.muriendo = false;
      r.cuadroAtaque = r.cuadroHerido = 2;
      r.cuadrosDerrota = [2];
      r.animCaminar = 'jefa-correr';
      r.minX = x - 150;
      r.maxX = x + 150;
      this.limitesDePiso(r, piso * 4, x * 4);
      r.pisoMin += 40;
      r.pisoMax -= 40;
      r.dir = -1;
      r.anims.play('jefa-correr');
      this.jefe = r;
      // Cada tanto salta encima de ustedes.
      this.time.addEvent({
        delay: 2600,
        loop: true,
        callback: () => {
          if (r.active && !r.muriendo && !this.muerto && this.objetivoDe(r)) r.setVelocityY(-280);
        },
      });
    }

    // Al morir un jefe en este nivel no suelta tarjeta (como Marlon): se abre la salida.
    derrotarZombie(z) {
      if (z !== this.jefe) return super.derrotarZombie(z);
      z.esJefe = false;
      super.derrotarZombie(z);
      this.jefe = null;
      this.mostrarMensaje('¡Vencieron a la rata gigante!\nSuban por la escalera de salida.', '#66ff88');
      this.setObjetivo('Suban a la salida del F: la escalera del fondo');
      return undefined;
    }

    // La conversación mientras caminan (no detiene el juego).
    revisarCharla() {
      // Al llegar a las aguas radiactivas (segundo piso bajo tierra).
      if (!this.charlaAguasHecha && this.pisoActual === 2) {
        this.charlaAguasHecha = true;
        this.time.delayedCall(4500, () => decir(this, [['Mariana', '¡De razón dicen que el brote de zombis inició aquí!']]));
      }
      if (this.charlaHecha || this.pisoActual !== 1) return;
      this.charlaHecha = true;
      // (espera a que se quite el nombre del piso)
      this.time.delayedCall(4500, () => decir(this, [
        ['Camilo', '¿Por qué hay zombis en las alcantarillas?'],
        ['Mariana', 'Tal vez todos pensaron en irse por aquí...'],
        ['Mariana', '...y los mordieron antes de que pudieran salir.'],
        ['Camilo', 'Entonces mejor no nos quedemos a averiguarlo.'],
      ]));
    }

    // Cada enemigo se queda en su tramo (no se cae a los charcos). Medidas x4, como en crearZombie.
    limitesDePiso(e, piso, x) {
      const y = piso / 4;
      const medio = x / 4;
      const t = TRAMOS.find(([a, b, altura]) => altura === y && medio >= a && medio <= b) || [0, ANCHO_MUNDO];
      e.pisoMin = t[0] + 14;
      e.pisoMax = t[1] - 14;
      e.minX = Math.max(e.minX, e.pisoMin);
      e.maxX = Math.min(e.maxX, e.pisoMax);
    }

    // Modo ?prueba: teclas 1 a 6 saltan a distintas partes y 7 va a la salida.
    atenderTeclasPrueba() {
      const t = this.teclasPrueba;
      const sitios = {
        ONE: [440, 470], TWO: [1500, 470], THREE: [2150, 690], FOUR: [920, 690],
        FIVE: [250, 910], SIX: [1400, 910], SEVEN: [2100, 910],
      };
      for (const [tecla, [x, piso]] of Object.entries(sitios)) {
        if (!Phaser.Input.Keyboard.JustDown(t[tecla])) continue;
        for (const j of this.jugadores) j.sprite.setPosition(x, piso - 42).setVelocity(0, 0);
        this.puntoCamara.setPosition(x, piso - 42);
        this.seguirCamara(1);
      }
      if (Phaser.Input.Keyboard.JustDown(t.V)) {
        this.inmortal = !this.inmortal;
        this.mostrarMensaje(this.inmortal ? 'Inmortal: SÍ' : 'Inmortal: NO', '#ffcc66');
      }
    }

    // El líquido radiactivo quema y empuja hacia arriba.
    revisarCharcos() {
      for (const j of this.jugadores) {
        const s = j.sprite;
        const dentro = CHARCOS.some(([a, b, piso]) => s.x > a && s.x < b && s.body.bottom > piso + 14 && s.body.bottom < piso + 40);
        if (!dentro || this.inmortal || this.time.now < (this.proximaQuemadura.get(j) || 0)) continue;
        this.proximaQuemadura.set(j, this.time.now + 700);
        j.salud = Math.max(0, j.salud - 10);
        sonar('quemado');
        s.setVelocityY(-330);
        s.setTint(0x66ff44);
        this.time.delayedCall(200, () => !this.muerto && s.clearTint());
        this.actualizarMarcadores();
        if (j.salud <= 0) this.perderVida(j);
      }
    }

    update() {
      super.update();
      // La oscuridad solo bajo tierra, centrada en los jugadores.
      const c = this.cameras.main;
      this.velo.setPosition(this.puntoCamara.x - c.scrollX, this.puntoCamara.y - c.scrollY);
      this.velo.setAlpha(Phaser.Math.Clamp((this.puntoCamara.y - 260) / 120, 0, 1));
      if (this.enDialogo || this.muerto || this.terminando) return;
      this.revisarCharcos();
      this.revisarCharla();
      if (PRUEBA_K(this)) return;

      const n = [300, 490, 710].filter((y) => this.puntoCamara.y > y).length;
      if (n !== this.pisoActual) {
        this.pisoActual = n;
        if (this.avisoPiso) this.avisoPiso.destroy();
        this.avisoPiso = this.mostrarMensaje(NOMBRES[n], '#aaff88');
      }

      // Salida: los DOS junto a la última escalera.
      const enSalida = (j) => Math.abs(j.sprite.x - SALIDA_X) < 30 && j.sprite.body.bottom > 750 && j.sprite.body.bottom < 920;
      if (!this.jefe && this.jugadores.every(enSalida)) {
        this.terminando = true;
        for (const j of this.jugadores) {
          this.terminarGolpe(j);
          j.sprite.setVelocity(0, 0);
          j.sprite.anims.stop();
          j.sprite.body.allowGravity = false;
        }
        for (const z of this.zombies.getChildren()) z.body.enable = false;
        c.fadeOut(1500, 0, 0, 0);
        c.once('camerafadeoutcomplete', () => this.terminarNivel());
      }
    }

    terminarNivel() {
      this.cameras.main.resetFX();
      this.velo.setAlpha(0);
      for (const j of this.jugadores) j.sprite.setVisible(false);
      escenaFinal(this);
    }

    // En el Nivel 1 esto es el beso; aquí no hay final animado todavía.
    actualizarFinal() {}
  };
}
