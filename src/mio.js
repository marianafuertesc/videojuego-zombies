// Nivel 6: el MIO. Entran por la puerta de atrás de un bus de tres vagones y avanzan hasta
// el frente eliminando zombis. La cámara los sigue y, en los acordeones grises, todos
// pasan por detrás.
// Mariana: A / D, W saltar, F disparar, S recargar. Camilo: ← →, ↑, Shift, ↓.
import { talla } from './tallas.js';
import { globoPixel, ESCALA_GLOBO } from './globo-pixel.js';
import Phaser from 'phaser';
import { sonar } from './sonidos.js';
import { ZOMBIS_DE_MARIANA } from './zombis-nuevos.js';

const ANCHO = 400; // lo que se ve: un vagón
const ALTO = 225;
const ZOOM = 3;
const LARGO = ANCHO * 3; // los tres vagones
const PISO = 161; // donde pisan
const INICIO_X = 40;
const FIN_X = 1110; // la silla del conductor
const PUERTA_X = 1048; // la puerta de adelante, por donde sacan al conductor
const DEMO = new URLSearchParams(window.location.search).has('demo');

const ESCALA = 2.3; // tamaño de ustedes (unos 2/3 del alto del bus, como una persona)
const CARGADOR = 7;
const CADENCIA = 450; // ms entre disparos
const RECARGA = 1600;
const GOLPES = 5; // lo que aguanta cada uno antes de perder una vida
const DANO_FLECHA = 2; // una flecha quita el doble que un mordisco

const MANDOS = {
  mariana: { izq: 'A', der: 'D', salto: 'W', fuego: 'F', recarga: 'S' },
  camilo: { izq: 'LEFT', der: 'RIGHT', salto: 'UP', fuego: 'SHIFT', recarga: 'DOWN' },
};

// Cada tipo de zombi: tamaño de sus cuadros, tiros que aguanta y rapidez.
const TIPOS = {
  zombi: { w: 34, h: 38, vida: 5, vel: 30 },
  zombi_chica: { w: 34, h: 42, vida: 5, vel: 42 },
  zombi_balde: { w: 34, h: 42, vida: 7, vel: 24 },
  zombi_azul: { w: 48, h: 64, vida: 6, vel: 36 },
  zombi_castano: { w: 48, h: 64, vida: 6, vel: 34 },
  zombi_pelirroja: { w: 44, h: 44, vida: 5, vel: 40 },
  zombi_cajero: { w: 44, h: 44, vida: 6, vel: 36 },
  zombi_repartidor: { w: 44, h: 44, vida: 5, vel: 48 },
  zombi_abuelo: { w: 44, h: 44, vida: 7, vel: 22 },
  zombi_calvo: { w: 44, h: 44, vida: 5, vel: 52 },
  zombi_triangulo: { w: 44, h: 44, vida: 5, vel: 46 },
  zombi_rosa: { w: 44, h: 44, vida: 6, vel: 38 },
  zombi_arquera: { w: 44, h: 44, vida: 11, vel: 26 },
  zombi_conductor: { w: 44, h: 44, vida: 20, vel: 30 },
};
const ALTO_ZOMBI = 60; // todos se ven de la misma altura
const ALTO_CONDUCTOR = 68; // el jefe, un poco más grande
const FLECHA = 210; // rapidez de las flechas
const TENSAR = 700; // ms que apunta antes de soltar: da tiempo de saltar

// Dónde espera cada zombi: cada vagón trae más y más difíciles.
const ZOMBIS = [
  ['zombi', 250], ['zombi_pelirroja', 300], ['zombi_balde', 350], ['zombi_rosa', 385],
  ['zombi_cajero', 520], ['zombi_repartidor', 550], ['zombi_calvo', 580], ['zombi_triangulo', 640], ['zombi_arquera', 720], ['zombi_abuelo', 760],
  ['zombi_rosa', 850], ['zombi_castano', 880], ['zombi_pelirroja', 925], ['zombi_cajero', 965], ['zombi_calvo', 1005], ['zombi_triangulo', 1040],
  ['zombi_conductor', 1090], // espera al volante hasta que no quede nadie más
];

export default class EscenaMio extends Phaser.Scene {
  constructor() {
    super('Mio');
  }

  preload() {
    for (const n of ['mariana', 'camilo']) {
      this.load.spritesheet(n, `assets/personajes/${n}_caminar.png`, { frameWidth: 32, frameHeight: 32 });
    }
    for (const [clave, t] of Object.entries(TIPOS)) {
      this.load.spritesheet(clave, `assets/personajes/${clave}.png`, { frameWidth: t.w, frameHeight: t.h });
    }
    // La arquera tensando y soltando: cuadros 3 y 4 apunta, 5 suelta la flecha.
    this.load.spritesheet('zombi_arquera_tiro', 'assets/personajes/zombi_arquera_tiro.png', { frameWidth: 44, frameHeight: 44 });
    for (let i = 1; i <= 3; i++) this.load.image(`vagon${i}`, `assets/niveles/mio/vagon${i}.webp`);
  }

  create(datos = {}) {
    this.cameras.main.setOrigin(0, 0).setZoom(ZOOM).setScroll(0, 0).fadeIn(600, 0, 0, 0);
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.teclas = this.input.keyboard.addKeys({ A: K.A, D: K.D, W: K.W, S: K.S, F: K.F, LEFT: K.LEFT, RIGHT: K.RIGHT, UP: K.UP, DOWN: K.DOWN, SHIFT: K.SHIFT });
    // Con un toque corto de Enter basta (también si el computador va lento).
    this.input.keyboard.on('keydown-ENTER', (e) => {
      if (!e.repeat && this.esperando && this.time.now > this.esperando.desde) this.seguirCharla();
    });
    this.crearTexturas();
    this.bus();

    this.vidas = datos.vidas ?? 3;
    this.balas = [];
    this.flechas = [];
    this.esperando = null;
    this.fase = 'pelea';
    this.quien = {};
    for (const [nombre, x] of [['mariana', 80], ['camilo', INICIO_X + 8]]) {
      this.animar('mio-' + nombre, nombre, 0, 3, 9);
      const s = this.add.sprite(x, PISO, nombre, 0).setOrigin(0.5, 30 / 32).setScale(ESCALA).setDepth(nombre === 'mariana' ? 31 : 30).setFlipX(true);
      const arma = this.add.image(x + 13, PISO - 19, 'eagle').setDepth(32);
      this.quien[nombre] = { nombre, s, arma, dir: 1, vy: 0, golpes: GOLPES, inmune: 0, balas: CARGADOR, listo: 0, recargando: 0 };
    }
    this.zombis = ZOMBIS.map(([clave, x]) => {
      const t = TIPOS[clave];
      this.animar('mio-' + clave, clave, 1, 4, 6);
      const m = talla(clave);
      const escala = (clave === 'zombi_conductor' ? ALTO_CONDUCTOR : ALTO_ZOMBI) / m.alto;
      const s = this.add.sprite(x, PISO, clave, 0).setOrigin(0.5, m.pies / m.cuadro).setScale(escala).setDepth(20);
      s.setFlipX(false);
      return { s, clave, t, vida: t.vida, herido: 0, golpea: 0, tensa: 0, dispara: 0, suelta: 0 };
    });
    this.barras = this.add.graphics().setDepth(45);
    this.marcador();
    this.pintarMarcador();
    // Si ya los mordieron y están repitiendo, no vuelven a pagar.
    if (datos.vidas === undefined) this.subir();
    else this.empezarPelea();
  }

  animar(clave, hoja, desde, hasta, rapidez) {
    if (this.anims.exists(clave)) return;
    this.anims.create({ key: clave, frames: this.anims.generateFrameNumbers(hoja, { start: desde, end: hasta }), frameRate: rapidez, repeat: -1 });
  }

  crearTexturas() {
    if (this.textures.exists('eagle')) return;
    const c = this.textures.createCanvas('eagle', 16, 10);
    const g = c.getContext();
    const r = (color, x, y, w, h) => {
      g.fillStyle = color;
      g.fillRect(x, y, w, h);
    };
    r('#17121c', 0, 0, 16, 5);
    r('#c9ccd4', 1, 1, 14, 3);
    r('#17121c', 1, 4, 6, 6);
    r('#4a3428', 2, 5, 4, 4);
    c.refresh();
  }

  // Los tres vagones, uno al lado del otro, y encima los acordeones para que tapen.
  bus() {
    for (let i = 0; i < 3; i++) {
      const clave = `vagon${i + 1}`;
      this.textures.get(clave).setFilter(Phaser.Textures.FilterMode.LINEAR);
      this.add.image(i * ANCHO, 0, clave).setOrigin(0).setDisplaySize(ANCHO, ALTO).setDepth(0);
    }
    // Franjas de cada dibujo (en sus propios píxeles) que van por delante de los personajes.
    const delante = [['vagon1', 0, 1578, 94], ['vagon2', 1, 0, 98], ['vagon2', 1, 1578, 94], ['vagon3', 2, 0, 98]];
    for (const [clave, i, x, ancho] of delante) {
      this.add.image(i * ANCHO, 0, clave).setOrigin(0).setDisplaySize(ANCHO, ALTO).setCrop(x, 190, ancho, 645).setDepth(50);
    }
  }

  letras(x, y, texto, tam, color) {
    return this.add.text(x, y, texto, { fontFamily: 'monospace', fontSize: `${tam}px`, color, resolution: ZOOM, align: 'center' }).setOrigin(0.5);
  }

  // Un letrero fijo en la pantalla (no se mueve con la cámara).
  letrero(x, y, texto, tam, color) {
    return this.letras(x, y, texto, tam, color).setDepth(600).setScrollFactor(0).setBackgroundColor('#000000aa').setPadding(3, 1, 3, 1);
  }

  marcador() {
    // Un recuadro por jugador: nombre, barra de vida y balas.
    this.cuadros = this.add.graphics().setDepth(600).setScrollFactor(0);
    const fijo = (x, y, texto, color) => this.letras(x, y, texto, 7, color).setOrigin(0, 0).setDepth(601).setScrollFactor(0);
    this.textos = {};
    for (const [nombre, x, rotulo] of [['mariana', 6, 'Mariana'], ['camilo', ANCHO - 96, 'Camilo']]) {
      fijo(x + 4, 6, rotulo, '#ffffff');
      this.textos[nombre] = fijo(x + 4, 23, '', '#ffd54a');
    }
    this.vidaEncima = this.add.graphics().setDepth(46); // la barrita sobre la cabeza
    this.textoVidas = this.letrero(ANCHO / 2, 10, '', 8, '#ff6a70');
    this.textoObjetivo = this.letrero(ANCHO / 2, 22, '', 7, '#ffd54a');
  }

  empezarPelea() {
    this.fase = 'pelea';
    for (const j of Object.values(this.quien)) j.arma.setVisible(true);
    const ayuda = this.letrero(ANCHO / 2, ALTO - 12, 'Mariana: A/D · W saltar · F disparar · S recargar\nCamilo: ← → · ↑ saltar · Shift disparar · ↓ recargar', 7, '#ffffff');
    this.time.delayedCall(7000, () => ayuda.destroy());
  }

  // Antes de pelear: se suben por la puerta de atrás y cada uno pasa su tarjeta.
  subir() {
    this.fase = 'subiendo';
    const { mariana, camilo } = this.quien;
    for (const [j, x] of [[mariana, 66], [camilo, 34]]) {
      j.arma.setVisible(false);
      j.s.setPosition(x, PISO + 46).setAlpha(0);
      this.tweens.add({ targets: j.s, alpha: 1, duration: 500 });
    }
    // Un brinco para subir el escalón.
    const trepar = (j, espera, despues) => {
      this.time.delayedCall(espera, () => {
        sonar('escalon');
        this.tweens.add({ targets: j.s, y: PISO - 8, duration: 260, ease: 'Sine.easeOut', onComplete: () => {
          this.tweens.add({ targets: j.s, y: PISO, duration: 140, onComplete: despues });
        } });
      });
    };
    trepar(mariana, 900, () => this.caminar('mariana', 92, () => this.pasarTarjeta(mariana, () => {
      this.caminar('mariana', 150);
      trepar(camilo, 100, () => this.caminar('camilo', 92, () => this.pasarTarjeta(camilo, () => {
        this.time.delayedCall(400, () => this.empezarPelea());
      })));
    })));
  }

  // La mímica: saca la tarjeta, la acerca al lector amarillo y suena el "bip".
  pasarTarjeta(j, despues) {
    const tarjeta = this.add.container(j.s.x + 13, PISO - 20).setDepth(70);
    tarjeta.add([
      this.add.rectangle(0, 0, 11, 7, 0x2a7fd8).setStrokeStyle(1, 0x17121c),
      this.add.rectangle(0, -1, 9, 2, 0xffffff),
    ]);
    this.tweens.add({ targets: tarjeta, x: 106, y: PISO - 46, duration: 380, onComplete: () => {
      sonar('bip');
      const bip = this.letras(108, PISO - 66, '¡Bip!', 9, '#7dff8a').setDepth(71).setStroke('#0d2a12', 3);
      const luz = this.add.circle(106, PISO - 48, 5, 0x7dff8a, 0.8).setDepth(69);
      this.tweens.add({ targets: [bip, luz], alpha: 0, y: '-=6', delay: 350, duration: 350, onComplete: () => {
        bip.destroy();
        luz.destroy();
        tarjeta.destroy();
        despues();
      } });
    } });
  }

  // Un globo de texto; se pasa a la siguiente frase con Enter.
  decir(quien, texto, despues) {
    const s = this.quien[quien].s;
    const globo = globoPixel(this, texto);
    const izq = this.cameras.main.scrollX;
    const x = Phaser.Math.Clamp(s.x, izq + 10, izq + ANCHO - (globo.width - 11) * ESCALA_GLOBO - 4);
    globo.setPosition(x, PISO - 66).setScale(0).setDepth(620);
    this.tweens.add({ targets: globo, scale: ESCALA_GLOBO, duration: 200, ease: 'Back.easeOut' });
    const nombre = quien === 'mariana' ? 'Mariana' : 'Camilo';
    const pista = this.letrero(ANCHO / 2, ALTO - 12, `${nombre}: pulsa Enter ↵`, 7, '#ffd54a');
    sonar('voz');
    this.esperando = {
      desde: this.time.now + 300,
      seguir: () => {
        globo.destroy();
        pista.destroy();
        despues();
      },
    };
    if (DEMO) this.time.delayedCall(2500, () => this.seguirCharla());
  }

  seguirCharla() {
    const e = this.esperando;
    this.esperando = null;
    if (e) e.seguir();
  }

  pintarMarcador() {
    this.cuadros.clear();
    this.vidaEncima.clear();
    // Barra: verde, amarilla a la mitad y roja cuando casi no queda.
    const barra = (g, x, y, ancho, alto, parte) => {
      g.fillStyle(0x17121c).fillRect(x - 1, y - 1, ancho + 2, alto + 2);
      g.fillStyle(0x4a2a30).fillRect(x, y, ancho, alto);
      g.fillStyle(parte > 0.6 ? 0x55d46a : parte > 0.2 ? 0xf2c230 : 0xe0332b).fillRect(x, y, ancho * parte, alto);
    };
    for (const j of Object.values(this.quien)) {
      const x = j.nombre === 'mariana' ? 6 : ANCHO - 96;
      this.cuadros.fillStyle(0x000000, 0.65).fillRect(x, 4, 90, 29);
      barra(this.cuadros, x + 5, 16, 80, 5, j.golpes / GOLPES);
      this.textos[j.nombre].setText(j.recargando ? 'RECARGANDO...' : '▮'.repeat(j.balas) + '▯'.repeat(CARGADOR - j.balas));
      if (this.fase === 'pelea') barra(this.vidaEncima, j.s.x - 13, j.s.y - 70 - (j.nombre === 'camilo' ? 6 : 0), 26, 3, j.golpes / GOLPES);
    }
    this.textoVidas.setText('♥'.repeat(this.vidas));
    const faltan = this.zombis.filter((z) => z.vida > 0 && z.clave !== 'zombi_conductor').length;
    this.textoObjetivo.setText(faltan ? `Lleguen al frente · quedan ${faltan} zombis` : '¡Saquen al conductor! →');
  }

  // Qué está haciendo cada uno: con el teclado, o solo (modo demostración).
  ordenes(j) {
    if (!DEMO) {
      const t = this.teclas;
      const m = MANDOS[j.nombre];
      return { dir: (t[m.der].isDown ? 1 : 0) - (t[m.izq].isDown ? 1 : 0), salto: t[m.salto].isDown, fuego: t[m.fuego].isDown, recarga: t[m.recarga].isDown };
    }
    const vista = this.cameras.main.scrollX + ANCHO;
    const cerca = this.zombis
      .filter((z) => z.vida > 0 && z.s.x < vista && !this.dormido(z))
      .sort((a, b) => Math.abs(a.s.x - j.s.x) - Math.abs(b.s.x - j.s.x))[0];
    if (!cerca) return { dir: 1, fuego: false };
    const lejos = cerca.s.x - j.s.x;
    const hacia = Math.sign(lejos) || 1;
    const dir = Math.abs(lejos) < 55 ? -hacia : Math.abs(lejos) > 150 ? hacia : 0;
    return { dir, fuego: true, mira: hacia };
  }

  moverJugadores(ahora, dt) {
    const vista = this.cameras.main.scrollX;
    for (const j of Object.values(this.quien)) {
      const o = this.ordenes(j);
      const s = j.s;
      if (o.dir) {
        j.dir = o.dir;
        // No se pueden salir de la pantalla: así ninguno deja atrás al otro.
        s.x = Phaser.Math.Clamp(s.x + o.dir * 80 * dt, Math.max(INICIO_X, vista + 14), Math.min(FIN_X, vista + ANCHO - 14));
      }
      if (o.mira) j.dir = o.mira;
      if (o.salto && s.y >= PISO) {
        j.vy = -210;
        sonar('salto');
      }
      j.vy += 560 * dt;
      s.y = Math.min(PISO, s.y + j.vy * dt);
      if (s.y >= PISO) j.vy = 0;

      s.setFlipX(j.dir > 0); // el dibujo mira a la izquierda
      if (o.dir && s.y >= PISO) {
        s.play('mio-' + j.nombre, true);
        sonar('paso', 270);
      } else s.stop().setFrame(o.dir ? 1 : 0);
      s.setAlpha(ahora < j.inmune && Math.floor(ahora / 80) % 2 ? 0.35 : 1);
      j.arma.setPosition(s.x + j.dir * 13, s.y - 19 + (j.recargando ? 5 : 0)).setFlipX(j.dir < 0).setAngle(j.recargando ? j.dir * 50 : 0);

      if (j.recargando) {
        if (ahora >= j.recargando) {
          j.recargando = 0;
          j.balas = CARGADOR;
          sonar('recoger');
        }
      } else if ((o.recarga && j.balas < CARGADOR) || j.balas === 0) {
        j.recargando = ahora + RECARGA;
        sonar('interruptor');
      } else if (o.fuego && ahora >= j.listo) {
        j.listo = ahora + CADENCIA;
        j.balas--;
        sonar('disparo');
        const b = this.add.rectangle(s.x + j.dir * 22, s.y - 20, 6, 2, 0xffd54a).setStrokeStyle(1, 0x7a4a10).setDepth(35);
        b.vx = j.dir * 360;
        this.balas.push(b);
      }
    }
  }

  // El conductor no se mueve (ni le entran balas) mientras quede otro zombi.
  dormido(z) {
    return z.clave === 'zombi_conductor' && this.zombis.some((o) => o !== z && o.vida > 0);
  }

  moverZombis(ahora, dt) {
    const vista = this.cameras.main.scrollX + ANCHO;
    const jugadores = Object.values(this.quien);
    this.barras.clear();
    for (const z of this.zombis) {
      if (z.vida <= 0) continue;
      const s = z.s;
      const presa = jugadores.reduce((a, b) => (Math.abs(a.s.x - s.x) <= Math.abs(b.s.x - s.x) ? a : b));
      const lejos = presa.s.x - s.x;
      if (z.clave === 'zombi_arquera' && !z.tensa && ahora >= z.suelta && s.texture.key !== z.clave) s.setTexture(z.clave, 0);
      if (ahora < z.herido) {
        s.stop().setFrame(6);
      } else if (s.x > vista + 10 || this.dormido(z)) {
        s.stop().setFrame(0); // todavía no los ha visto
      } else if (Math.abs(lejos) < 20) {
        s.stop().setFrame(5);
        // Saltando se le pasa por encima sin que alcance a pegar.
        if (presa.s.y > PISO - 24 && ahora >= z.golpea) {
          z.golpea = ahora + 900;
          this.herirJugador(presa, s.x);
        }
      } else if (ahora < z.suelta) {
        // se queda un momento con el arco recién soltado
      } else if (z.clave === 'zombi_arquera' && (z.tensa || (Math.abs(lejos) < 250 && ahora >= z.dispara))) {
        this.arquera(z, ahora, lejos);
      } else {
        s.x += Math.sign(lejos) * z.t.vel * dt;
        s.play('mio-' + z.clave, true);
      }
      s.setFlipX(lejos > 0);
      if (z.vida < z.t.vida) {
        this.barras.fillStyle(0x17121c).fillRect(s.x - 11, PISO - 76, 22, 4);
        this.barras.fillStyle(0xd8323c).fillRect(s.x - 10, PISO - 75, (20 * z.vida) / z.t.vida, 2);
      }
    }
  }

  // Tensa el arco un momento y suelta la flecha. Se esquiva saltando.
  arquera(z, ahora, lejos) {
    z.s.stop().setTexture('zombi_arquera_tiro', z.tensa && z.tensa - ahora < TENSAR / 2 ? 4 : 3);
    if (!z.tensa) {
      z.tensa = ahora + TENSAR;
      sonar('interruptor');
      return;
    }
    if (ahora < z.tensa) return;
    z.tensa = 0;
    z.dispara = ahora + 1800;
    z.suelta = ahora + 260;
    z.s.setFrame(5);
    const dir = Math.sign(lejos) || -1;
    const g = this.add.graphics().setDepth(36).setPosition(z.s.x + dir * 22, PISO - 28); // sale del arco
    g.fillStyle(0x6a4424).fillRect(-9, -1, 18, 2);
    g.fillStyle(0xd8dce4).fillTriangle(dir * 13, 0, dir * 8, -3, dir * 8, 3);
    g.fillStyle(0xd8323c).fillRect(dir > 0 ? -11 : 7, -3, 4, 6);
    g.vx = dir * FLECHA;
    this.flechas.push(g);
    sonar('salto');
  }

  moverFlechas(dt) {
    const vista = this.cameras.main.scrollX;
    this.flechas = this.flechas.filter((f) => {
      f.x += f.vx * dt;
      // Le da a quien tenga los pies por debajo de la flecha.
      const j = Object.values(this.quien).find((p) => Math.abs(p.s.x - f.x) < 10 && p.s.y > f.y);
      if (j) this.herirJugador(j, f.x - Math.sign(f.vx) * 10, DANO_FLECHA);
      if (j || f.x < vista - 20 || f.x > vista + ANCHO + 20) {
        f.destroy();
        return false;
      }
      return true;
    });
  }

  moverBalas(dt) {
    const vista = this.cameras.main.scrollX;
    this.balas = this.balas.filter((b) => {
      const antes = b.x;
      b.x += b.vx * dt;
      const [desde, hasta] = [Math.min(antes, b.x) - 9, Math.max(antes, b.x) + 9];
      const z = this.zombis.find((z) => z.vida > 0 && !this.dormido(z) && z.s.x >= desde && z.s.x <= hasta && b.y > PISO - z.s.displayHeight);
      if (z) this.herirZombi(z, Math.sign(b.vx));
      if (z || b.x < vista - 10 || b.x > vista + ANCHO + 10) {
        b.destroy();
        return false;
      }
      return true;
    });
  }

  herirZombi(z, dir) {
    z.vida--;
    const jefe = z.clave === 'zombi_conductor';
    if (!jefe) {
      z.herido = this.time.now + 160;
      z.tensa = 0; // un disparo le daña la puntería
      z.s.x += dir * 5;
    }
    if (z.vida > 0) {
      sonar('quejido', 120);
      return;
    }
    sonar('zombiMuere');
    z.s.stop().setTexture(TIPOS[z.clave].hoja || z.clave, 6);
    if (jefe) return; // a este lo sacan del bus en la escena final
    this.tweens.add({ targets: z.s, angle: 90 * dir, alpha: 0, duration: 500, onComplete: () => z.s.destroy() });
  }

  herirJugador(j, desdeX, dano = 1) {
    if (this.time.now < j.inmune || this.fase !== 'pelea') return;
    j.inmune = this.time.now + 1200;
    j.golpes = Math.max(0, j.golpes - dano);
    j.s.x = Phaser.Math.Clamp(j.s.x + (j.s.x < desdeX ? -14 : 14), INICIO_X, FIN_X);
    sonar('dano');
    this.cameras.main.shake(100, 0.004);
    if (j.golpes > 0) return;
    this.vidas--;
    sonar('caida');
    this.fase = 'perdio';
    this.pintarMarcador();
    this.letrero(ANCHO / 2, 100, this.vidas > 0 ? '¡Los mordieron!\nOtra vez' : 'Se acabaron las vidas\nDe nuevo desde el comienzo del bus', 10, '#ffffff');
    this.time.delayedCall(2200, () => this.scene.restart({ vidas: this.vidas > 0 ? this.vidas : 3 }));
  }

  // Cayó el conductor: lo sacan por la puerta y Camilo se sienta a manejar.
  terminar() {
    this.fase = 'fin';
    for (const f of this.flechas) f.destroy();
    for (const b of this.balas) b.destroy();
    this.flechas = [];
    this.balas = [];
    this.barras.clear();
    this.vidaEncima.clear();
    this.textoObjetivo.setVisible(false);
    for (const j of Object.values(this.quien)) {
      j.s.stop().setFrame(0).setAlpha(1);
      j.s.y = PISO;
      j.arma.setVisible(false);
    }
    const c = this.zombis.find((z) => z.clave === 'zombi_conductor').s;
    this.tweens.add({ targets: this.cameras.main, scrollX: LARGO - ANCHO, duration: 800 });
    this.tweens.add({
      targets: c,
      x: PUERTA_X,
      duration: 800,
      onComplete: () => {
        sonar('puerta');
        c.setDepth(60);
        this.tweens.add({ targets: c, y: ALTO + 70, x: PUERTA_X - 60, angle: -200, duration: 900, ease: 'Back.easeIn', onComplete: () => c.destroy() });
      },
    });
    this.time.delayedCall(1900, () => {
      this.caminar('mariana', 1064);
      this.caminar('camilo', 1101, () => this.sentarse());
    });
  }

  // Camilo se sienta al volante, arrancan y se pasa a verlos desde el cielo.
  sentarse() {
    const camilo = this.quien.camilo.s;
    sonar('recoger');
    camilo.setCrop(0, 0, 32, 24); // sentado: las piernas quedan detrás del tablero
    this.tweens.add({ targets: camilo, y: PISO - 8, duration: 300 });
    const aviso = this.letrero(ANCHO / 2, 100, '¡Camilo toma el volante!', 11, '#ffd54a');
    this.time.delayedCall(1600, () => {
      aviso.destroy();
      this.decir('camilo', 'No puedo creer que pagamos 2 pasajes de MIO para manejarlo nosotros.', () => {
        this.decir('mariana', 'Al menos llegamos más rápido que en un MIO normal.', () => this.arrancar());
      });
    });
  }

  arrancar() {
    this.time.delayedCall(300, () => {
      sonar('puerta');
      this.cameras.main.shake(1200, 0.003);
    });
    this.time.delayedCall(1300, () => {
      this.cameras.main.fadeOut(700, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('ViajeMio'));
    });
  }

  caminar(nombre, x, despues) {
    const s = this.quien[nombre].s;
    s.setFlipX(x > s.x).play('mio-' + nombre);
    this.tweens.add({
      targets: s,
      x,
      duration: Math.abs(x - s.x) * 12 + 1,
      onUpdate: () => sonar('paso', 270),
      onComplete: () => {
        s.setFlipX(true).stop().setFrame(0);
        if (despues) despues();
      },
    });
  }

  update(tiempo, delta) {
    if (this.fase !== 'pelea') return;
    const dt = Math.min(delta, 50) / 1000;
    const ahora = this.time.now;
    this.moverJugadores(ahora, dt);
    this.moverZombis(ahora, dt);
    this.moverBalas(dt);
    this.moverFlechas(dt);
    if (this.fase !== 'pelea') return;

    // La cámara va con los dos, suavecito.
    const { mariana, camilo } = this.quien;
    const meta = Phaser.Math.Clamp((mariana.s.x + camilo.s.x) / 2 - ANCHO * 0.4, 0, LARGO - ANCHO);
    const c = this.cameras.main;
    c.scrollX += (meta - c.scrollX) * Math.min(1, dt * 5);
    this.pintarMarcador();
    if (this.zombis.every((z) => z.vida <= 0)) this.terminar();
  }
}
