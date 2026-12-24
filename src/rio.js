// El río: en canoa hasta el final de la corriente. Soto rema en el centro, sonriendo, y
// Camilo (atrás) y Mariana (adelante) les disparan a las pirañas voladoras con el mouse.
import Phaser from 'phaser';
import { MARIANA, EN_LINEA } from './modo.js';
import { sonar } from './sonidos.js';
import { sotoLleno } from './selfie-soto.js';
import { crearCharla } from './charla.js';

const ANCHO = 400;
const ALTO = 225;
const AGUA = 150; // donde empieza el río
const BORDO = 176; // borde de arriba de la canoa
const ESCALA = 2.8; // Mariana y Camilo
const SITIO = { camilo: 122, soto: 196, mariana: 274 };
const GOLPES = 5; // mordiscos que aguanta cada uno; si uno cae, se repite el nivel
const CADENCIA = 150; // ms entre disparos: disparan una vez cada uno
const META = 100; // largo del río
const DEMO = new URLSearchParams(window.location.search).has('demo');

const CHARLA = [
  ['soto', 'Por el agua no hay zombies. Me lo comunicó la inteligencia de mi país.'],
  ['soto', 'Los zombies no saben nadar. ¿O sí? Ohh, sí.'],
  ['mariana', 'Sí, pero lo único es que hay...'],
  ['camilo', '...pirañas carnívoras voladoras.'],
  ['soto', 'Ah, sí, no me acordaba. Esas son mortales.'],
  ['soto', 'No pasa nada. Solo tenemos que sobrevivirlas y llegar al final de la corriente.'],
  ['soto', 'Yo remo. Ustedes dispárenles a los peces.'],
  ['mariana', 'Listo. Pero, Soto, si eres multimillonario, ¿no podías tener una lancha al menos?'],
  ['soto', 'Jajaja, no te pases.'],
  ['ambos', '¡Vamos!'],
];

export default class EscenaRio extends Phaser.Scene {
  constructor() {
    super('Rio');
  }

  preload() {
    for (const n of ['mariana', 'camilo']) {
      this.load.spritesheet(n, `assets/personajes/${n}_caminar.png`, { frameWidth: 32, frameHeight: 32 });
    }
    this.load.spritesheet('soto', 'assets/personajes/soto.png', { frameWidth: 24, frameHeight: 47 });
  }

  create(datos = {}) {
    this.cameras.main.setOrigin(0, 0).setZoom(3).fadeIn(700, 0, 0, 0);
    this.crearTexturas();
    this.fase = 'charla';
    this.avance = 0;
    this.peces = [];
    this.balas = [];
    this.sigPez = 0;
    this.sigDe = {};

    this.add.image(0, 0, 'rio-cielo').setOrigin(0);
    this.orilla = this.add.tileSprite(0, 62, ANCHO, 90, 'rio-orilla').setOrigin(0);
    this.corriente = this.add.tileSprite(0, AGUA, ANCHO, ALTO - AGUA, 'rio-agua').setOrigin(0);
    this.meta = this.add.image(ANCHO + 80, AGUA + 8, 'rio-muelle').setOrigin(0.5, 1);

    this.canoa = this.add.container(0, 0).setDepth(10);
    this.gente = {};
    const soto = this.add.sprite(SITIO.soto, BORDO + 6, sotoLleno(this), 0).setOrigin(0.5, 39 / 47).setScale(2);
    this.gente.soto = soto;
    for (const n of ['camilo', 'mariana']) {
      // sentados: el casco tapa las piernas
      this.gente[n] = this.add.sprite(SITIO[n], BORDO + 4, n, 0).setOrigin(0.5, 26 / 32).setScale(ESCALA).setFlipX(true);
      this.gente[n].setCrop(0, 0, 32, 28);
    }
    this.remo = this.add.image(SITIO.soto + 8, BORDO - 10, 'rio-remo').setOrigin(0.5, 0.1).setAngle(-20);
    this.armas = {};
    for (const n of ['camilo', 'mariana']) this.armas[n] = this.add.image(SITIO[n], BORDO - 28, 'rio-arma').setScale(1.4);
    const casco = this.add.image(ANCHO / 2 - 3, BORDO - 6, 'rio-canoa').setOrigin(0.5, 0);
    this.canoa.add([soto, this.gente.camilo, this.gente.mariana, this.armas.camilo, this.armas.mariana, casco, this.remo]);

    this.quien = {};
    for (const n of ['mariana', 'camilo']) this.quien[n] = { nombre: n, golpes: GOLPES, inmune: 0 };
    this.marcador();

    // La mira (como en la escena del carro): sigue el mouse, y con clic se dispara.
    this.input.mouse.disableContextMenu();
    this.mira = this.add.graphics().setDepth(620).setVisible(false);
    this.mira.lineStyle(3, 0x17121c, 0.8).strokeCircle(0, 0, 7);
    this.mira.lineStyle(1.5, 0xff5544).strokeCircle(0, 0, 7);
    this.mira.lineBetween(-11, 0, -4, 0).lineBetween(4, 0, 11, 0).lineBetween(0, -11, 0, -4).lineBetween(0, 4, 0, 11);
    this.mira.fillStyle(0xffffff).fillRect(-1, -1, 2, 2);
    this.clic = false;
    this.turno = 'mariana'; // a quién le toca el próximo disparo
    this.input.on('pointerdown', () => (this.clic = true));
    // En línea, Camilo tiene su propia mira (azul) y dispara con su mouse.
    this.mira2 = this.add.graphics().setDepth(620).setVisible(false);
    this.mira2.lineStyle(3, 0x17121c, 0.8).strokeCircle(0, 0, 7);
    this.mira2.lineStyle(1.5, 0x55bbff).strokeCircle(0, 0, 7);
    this.mira2.fillStyle(0xffffff).fillRect(-1, -1, 2, 2);
    this.mira2.setPosition(300, 100);
    EN_LINEA.miraAparte = EN_LINEA.activo;
    this.events.once('shutdown', () => (EN_LINEA.miraAparte = false));
    this.events.once('shutdown', () => this.input.setDefaultCursor('default'));

    if (!datos.reinicio) {
      this.enLaOrilla();
    } else this.empezar();
  }

  crearTexturas() {
    const lienzo = (clave, w, h, dibujar) => {
      if (this.textures.exists(clave)) return;
      const t = this.textures.createCanvas(clave, w, h);
      const g = t.getContext();
      const r = (color, x, y, ancho, alto) => {
        g.fillStyle = color;
        g.fillRect(Math.round(x), Math.round(y), Math.round(ancho), Math.round(alto));
      };
      const ovalo = (color, cx, cy, rx, ry) => {
        for (let y = -ry; y <= ry; y++) {
          const medio = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
          r(color, cx - medio, cy + y, medio * 2, 1);
        }
      };
      dibujar(r, ovalo);
      t.refresh();
    };
    const amanecer = (r, ovalo) => {
      ['#4b3f7a', '#8a5a8e', '#d97a7c', '#f5a46a', '#ffd07e'].forEach((c, i) => r(c, 0, i * 22, ANCHO, 23));
      r('#ffd07e', 0, 110, ANCHO, 115);
      ovalo('#fff0b8', 300, 104, 26, 26); // el sol saliendo
      ovalo('#6a4f7e', 80, 150, 140, 70);
      ovalo('#56416e', 330, 170, 150, 62);
    };
    lienzo('rio-cielo', ANCHO, ALTO, amanecer);
    lienzo('rio-amanecer', ANCHO, ALTO, (r, ovalo) => {
      amanecer(r, ovalo);
      r('#3f6f9e', 0, 92, ANCHO, 30); // el río, al fondo
      for (let i = 0; i < 40; i++) r(i % 3 ? '#f2b28a' : '#ffe3b0', (i * 71) % 390, 96 + ((i * 13) % 24), 10, 1);
      r('#b98d5c', 0, 120, ANCHO, 105); // la orilla seca
      r('#d9b377', 0, 120, ANCHO, 4);
      for (let i = 0; i < 60; i++) r('#9c7246', (i * 47) % 396, 128 + ((i * 17) % 92), 3, 2);
      for (const x of [14, 96, 168, 262, 388]) ovalo('#4f7a45', x, 121, 12, 6);
    });
    lienzo('rio-orilla', 200, 90, (r, ovalo) => {
      r('#2f6b3a', 0, 62, 200, 28);
      for (const [x, y, rx] of [[14, 56, 18], [46, 62, 14], [82, 52, 22], [120, 60, 16], [156, 50, 20], [186, 62, 14]]) {
        r('#5a3b22', x - 1, y, 4, 30);
        ovalo('#3f8f4a', x, y - 6, rx, 14);
        ovalo('#57a85a', x - 4, y - 10, rx - 8, 7);
      }
      r('#8a6a3c', 0, 84, 200, 6);
    });
    lienzo('rio-agua', 128, 75, (r) => {
      r('#2b7fb8', 0, 0, 128, 75);
      r('#3d97cc', 0, 0, 128, 20);
      for (let i = 0; i < 26; i++) r(i % 3 ? '#7cc4e6' : '#cdeefa', (i * 53) % 118, (i * 29) % 72, 9, 1);
    });
    lienzo('rio-canoa', 270, 40, (r) => {
      for (let y = 0; y < 34; y++) {
        const corte = Math.round((y / 34) ** 2 * 46);
        r(y % 9 === 8 ? '#5a331a' : '#8a5229', 4 + corte, 4 + y, 262 - corte * 2, 1);
      }
      r('#c98a4b', 0, 2, 270, 5);
      r('#5a331a', 0, 7, 270, 2);
    });
    lienzo('rio-remo', 14, 52, (r, ovalo) => {
      r('#c98a4b', 6, 0, 3, 36);
      r('#5a331a', 3, 0, 9, 3);
      ovalo('#a8672f', 7, 42, 6, 9);
    });
    lienzo('rio-arma', 16, 10, (r) => {
      r('#17121c', 0, 0, 16, 5);
      r('#c9ccd4', 1, 1, 14, 3);
      r('#17121c', 1, 4, 6, 6);
      r('#4a3428', 2, 5, 4, 4);
    });
    // Piraña voladora (mira a la derecha), dos cuadros de aleteo.
    [[0, 'rio-pez1'], [5, 'rio-pez2']].forEach(([baja, clave]) => {
      lienzo(clave, 24, 20, (r, ovalo) => {
        r('#a83a2c', 0, 7, 4, 8);
        ovalo('#5f8f6a', 12, 11, 9, 6);
        ovalo('#d9573f', 13, 13, 7, 3);
        r('#dff2ff', 7, 1 + baja * 2, 7, 4);
        r('#ffffff', 16, 8, 3, 3);
        r('#c4121c', 17, 9, 2, 2);
        r('#3a0d10', 17, 13, 6, 3);
        for (let x = 17; x < 23; x += 2) r('#ffffff', x, 13, 1, 1);
      });
    });
    lienzo('rio-muelle', 90, 50, (r) => {
      for (const x of [6, 30, 54, 78]) r('#5a331a', x, 18, 6, 32);
      r('#a8672f', 0, 14, 90, 8);
      r('#e3b84b', 40, 0, 3, 14);
      r('#e0332b', 43, 0, 16, 9);
    });
  }

  texto(x, y, texto, tam, color) {
    return this.add.text(x, y, texto, { fontFamily: 'monospace', fontSize: `${tam}px`, color, resolution: 3, stroke: '#000000', strokeThickness: 2, align: 'center' }).setDepth(601);
  }

  letrero(y, texto, tam, color = '#ffd54a') {
    return this.texto(ANCHO / 2, y, texto, tam, color).setOrigin(0.5).setBackgroundColor('#000000bb').setPadding(5, 2, 5, 2);
  }

  // Igual que en el primer nivel: el objetivo a la izquierda y las barras arriba a la derecha.
  marcador() {
    this.textoRio = this.texto(8, 6, '', 7, '#ffe08a');
    this.barras = this.add.graphics().setDepth(600);
    this.texto(ANCHO - 152, 6, 'Mariana', 10, '#ffffff');
    this.texto(ANCHO - 152, 20, 'Camilo', 10, '#ffffff');
    this.pintarMarcador();
  }

  pintarMarcador() {
    this.textoRio.setText(`Lleguen al final de la corriente · ${Math.floor(this.avance)}%`);
    const g = this.barras.clear();
    Object.values(this.quien).forEach((j, i) => {
      const x = ANCHO - 98;
      const y = 8 + i * 14;
      const parte = j.golpes / GOLPES;
      g.fillStyle(0x000000, 0.7).fillRect(x - 1, y - 1, 92, 8);
      g.fillStyle(parte > 0.35 ? 0x44cc44 : 0xdd3333).fillRect(x, y, Math.round(90 * parte), 6);
    });
  }

  // Antes de subirse: caminan por la tierra seca, ven la balsa (todavía sin meterla al agua)
  // y conversan ahí.
  enLaOrilla() {
    this.orillaSeca = this.add.container(0, 0).setDepth(650);
    this.orillaSeca.add([
      this.add.image(0, 0, 'rio-amanecer').setOrigin(0),
      this.add.ellipse(298, 176, 180, 10, 0x000000, 0.25),
      this.add.image(298, 150, 'rio-canoa').setOrigin(0.5, 0).setScale(0.68),
      this.add.image(352, 160, 'rio-remo').setAngle(72),
    ]);
    const sitios = { soto: 160, mariana: 100, camilo: 42 };
    Object.entries(sitios).forEach(([n, x], i) => {
      const esSoto = n === 'soto';
      const textura = esSoto ? sotoLleno(this) : n;
      const clave = 'rio-' + n;
      if (!this.anims.exists(clave)) {
        const [start, end] = esSoto ? [1, 4] : [0, 3];
        this.anims.create({ key: clave, frames: this.anims.generateFrameNumbers(textura, { start, end }), frameRate: 9, repeat: -1 });
      }
      // Caminan hacia la derecha: el dibujo de ustedes mira a la izquierda y el de Soto, no.
      const s = this.add.sprite(x - 200, 178, textura, 0).setOrigin(0.5, esSoto ? 1 : 30 / 32)
        .setScale(esSoto ? 2.4 : 3.6).setFlipX(!esSoto);
      this.orillaSeca.add(s);
      this.time.delayedCall(500 + i * 250, () => {
        s.play(clave);
        this.tweens.add({
          targets: s, x, duration: 2000,
          onUpdate: () => sonar('paso', 260),
          onComplete: () => {
            s.stop().setFrame(0);
            if (esSoto) s.setFlipX(true); // se voltea hacia ustedes
          },
        });
      });
    });
    this.time.delayedCall(3300, () => {
      this.charla = crearCharla(this);
      this.charlar(0);
    });
  }

  charlar(i) {
    if (i >= CHARLA.length) {
      this.subirALaCanoa();
      return;
    }
    const [quien, frase] = CHARLA[i];
    this.charla.decir(quien, frase, () => this.charlar(i + 1));
  }

  // Fundido: se suben y arrancan.
  subirALaCanoa() {
    this.cameras.main.fadeOut(600, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.charla.cerrar();
      this.orillaSeca.destroy();
      this.cameras.main.fadeIn(600, 0, 0, 0);
      this.empezar();
    });
  }

  empezar() {
    this.fase = 'pelea';
    this.sigPez = this.time.now + 1500;
    this.clic = false;
    this.mira.setVisible(true);
    this.input.setDefaultCursor('none');
    const ayuda = this.letrero(46, 'Apunten con el mouse y disparen con clic (déjenlo presionado)\nLas pirañas grandes necesitan 2 disparos', 7, '#ffffff');
    this.time.delayedCall(6000, () => ayuda.destroy());
  }

  // Disparan por turnos, cada uno desde su puesto, hacia la mira.
  miraDe(nombre) {
    return nombre === 'camilo' && EN_LINEA.activo ? this.mira2 : this.mira;
  }

  // `solo` es quien dispara cuando cada uno apunta por su lado; si no, se turnan.
  disparar(solo) {
    const clave = solo || 'juntos';
    if (this.time.now < (this.sigDe[clave] || 0)) return;
    this.sigDe[clave] = this.time.now + (solo ? CADENCIA * 2 : CADENCIA);
    if (!solo) this.turno = this.turno === 'mariana' ? 'camilo' : 'mariana';
    const quien = solo || this.turno;
    const arma = this.armas[quien];
    const mira = this.miraDe(quien);
    const a = Math.atan2(mira.y - arma.y, mira.x - arma.x);
    const s = this.add.rectangle(arma.x + Math.cos(a) * 12, arma.y + this.canoa.y + Math.sin(a) * 12, 7, 3, 0xffe27a).setDepth(20);
    s.rotation = a;
    this.balas.push({ s, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520 });
    sonar('disparo');
  }

  // Sale una piraña desde un lado o salta desde el agua, derecho a Mariana o a Camilo.
  // Una de cada tres es grande y aguanta dos disparos.
  nuevoPez() {
    const desde = Phaser.Math.Between(0, 2);
    // Siempre salen dentro de la pantalla, para que se les pueda disparar.
    const x = desde === 0 ? 26 : desde === 1 ? ANCHO - 26 : Phaser.Math.Between(26, ANCHO - 26);
    const y = desde === 2 ? ALTO - 18 : Phaser.Math.Between(50, 150);
    const presa = Phaser.Math.RND.pick(['mariana', 'camilo']);
    const grande = Math.random() < 0.33;
    const s = this.add.image(x, y, 'rio-pez1').setDepth(15).setScale(grande ? 2 : 1.2);
    const vel = (grande ? 42 : 60) + this.avance * 0.35;
    this.peces.push({ s, presa, vel, vida: grande ? 2 : 1, radio: grande ? 22 : 13, fase: Math.random() * 6 });
    // Aparecen con un saltico, para que se note de dónde salen.
    s.setAlpha(0);
    this.tweens.add({ targets: s, alpha: 1, duration: 200 });
    if (desde === 2) sonar('lanzar');
  }

  morder(nombre) {
    if (MARIANA) return;
    const j = this.quien[nombre];
    if (this.time.now < j.inmune) return;
    j.inmune = this.time.now + 1000;
    j.golpes--;
    sonar('mordisco');
    sonar('dano');
    this.cameras.main.shake(100, 0.004);
    const s = this.gente[nombre];
    s.setTint(0xff6666);
    this.time.delayedCall(200, () => s.clearTint());
    if (j.golpes > 0) return;
    this.fase = 'perdio';
    this.mira.setVisible(false);
    this.mira2.setVisible(false);
    sonar('caida');
    this.letrero(100, '¡Los mordieron!\nOtra vez', 10, '#ffffff');
    this.time.delayedCall(2200, () => this.scene.restart({ reinicio: true }));
  }

  llegar() {
    this.fase = 'fin';
    this.mira.setVisible(false);
    this.mira2.setVisible(false);
    this.input.setDefaultCursor('default');
    for (const p of this.peces) p.s.destroy();
    this.peces = [];
    this.tweens.add({ targets: this.meta, x: 372, duration: 2000, ease: 'Sine.easeOut' });
    this.time.delayedCall(2100, () => {
      sonar('victoria');
      this.letrero(80, '¡Llegaron al final de la corriente!', 12);
      this.time.delayedCall(2200, () => {
        this.cameras.main.fadeOut(700, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Torre'));
      });
    });
  }

  // La computadora juega: apunta a la piraña más cercana a la canoa.
  jugarSola() {
    const cerca = this.peces
      .map((p) => ({ p, d: Phaser.Math.Distance.Between(p.s.x, p.s.y, SITIO.soto, BORDO - 28) }))
      .sort((a, b) => a.d - b.d)[0];
    if (!cerca) return;
    this.mira.setPosition(cerca.p.s.x, cerca.p.s.y);
    this.disparar();
  }

  update(ahora, delta) {
    const dt = Math.min(delta, 50) / 1000;
    const andando = this.fase === 'pelea';
    const rapidez = andando ? 55 : this.fase === 'fin' ? 0 : 6;
    this.orilla.tilePositionX += rapidez * dt;
    this.corriente.tilePositionX += (rapidez * 1.6 + 8) * dt;
    this.canoa.y = Math.sin(ahora / 380) * 2;
    this.remo.angle = andando ? 8 + Math.sin(ahora / 230) * 30 : -20; // Soto rema

    // Cada uno gira hacia donde está la mira.
    for (const [n, arma] of Object.entries(this.armas)) {
      const mira = this.miraDe(n);
      const lado = andando ? (mira.x >= SITIO[n] ? 1 : -1) : n === 'mariana' ? 1 : -1;
      arma.setPosition(SITIO[n] + lado * 18, BORDO - 28).setFlipX(lado < 0);
      arma.rotation = andando ? Math.atan2(mira.y - arma.y, Math.abs(mira.x - arma.x)) * lado : 0;
      this.gente[n].setFlipX(lado > 0);
    }
    if (!andando) return;

    const raton = this.input.activePointer;
    if (DEMO) this.jugarSola();
    else {
      const punto = raton.positionToCamera(this.cameras.main);
      this.mira.setPosition(punto.x, punto.y);
      const tira = this.clic || raton.isDown;
      if (!EN_LINEA.activo) {
        if (tira) this.disparar();
      } else {
        this.mira2.setVisible(true).setPosition(EN_LINEA.raton.x * ANCHO, EN_LINEA.raton.y * ALTO);
        if (tira) this.disparar('mariana');
        if (EN_LINEA.raton.abajo) this.disparar('camilo');
      }
    }
    this.clic = false;

    this.avance = Math.min(META, this.avance + dt * 1.67); // más o menos un minuto
    if (ahora > this.sigPez) {
      this.sigPez = ahora + 750 - this.avance * 3.8; // cada vez salen más seguido
      this.nuevoPez();
    }

    for (const p of this.peces) {
      const blanco = this.gente[p.presa];
      const dx = blanco.x - p.s.x;
      const dy = blanco.y + this.canoa.y - 30 - p.s.y;
      const d = Math.hypot(dx, dy) || 1;
      p.s.x += (dx / d) * p.vel * dt;
      p.s.y += (dy / d) * p.vel * dt + Math.sin(ahora / 140 + p.fase) * 0.8;
      p.s.setFlipX(dx < 0).setTexture(Math.floor(ahora / 110) % 2 ? 'rio-pez1' : 'rio-pez2');
      if (d < p.radio) {
        p.muerto = true;
        this.morder(p.presa);
      }
    }
    for (const b of this.balas) {
      b.s.x += b.vx * dt;
      b.s.y += b.vy * dt;
      const pez = this.peces.find((p) => !p.muerto && Phaser.Math.Distance.Between(p.s.x, p.s.y, b.s.x, b.s.y) < p.radio);
      if (pez) {
        b.fuera = true;
        pez.vida--;
        if (pez.vida > 0) {
          sonar('golpe');
          pez.s.setTint(0xff7777);
          this.time.delayedCall(120, () => pez.s.active && pez.s.clearTint());
        } else {
          pez.muerto = true;
          sonar('ratonMuere');
          const chispa = this.add.circle(pez.s.x, pez.s.y, 5, 0xd9573f).setDepth(16);
          this.tweens.add({ targets: chispa, scale: 2.4, alpha: 0, duration: 250, onComplete: () => chispa.destroy() });
        }
      }
      if (b.s.x < -10 || b.s.x > ANCHO + 10 || b.s.y < -10 || b.s.y > ALTO + 10) b.fuera = true;
    }
    this.peces = this.peces.filter((p) => !p.muerto || (p.s.destroy(), false));
    this.balas = this.balas.filter((b) => !b.fuera || (b.s.destroy(), false));
    this.pintarMarcador();
    if (this.avance >= META) this.llegar();
  }
}
