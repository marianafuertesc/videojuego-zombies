// El final: llegan a la mansión de las montañas, conversan, sale el noticiero dos años
// después y terminan en el sofá viendo televisión.
import Phaser from 'phaser';
import { sonar, musicaNoticiero } from './sonidos.js';
import { crearCharla } from './charla.js';
import { globoPixel, ESCALA_GLOBO } from './globo-pixel.js';
import { FONDOS, pincel } from './noticiero.js';
import { fondoMansion, fondoRefugio, jaula, mascota, fondoTele, sofa, nuca, corazon } from './final-arte.js';

const ANCHO = 400;
const ALTO = 225;
const DEMO = new URLSearchParams(window.location.search).has('demo');

const EN_LA_CASA = [
  ['mariana', 'Amore, increíble lo de Soto. Este lugar es súper lindo.'],
  ['camilo', 'Sí, esas son las buenas amistades que hay que tener.'],
  ['mariana', 'Ya trajeron a toda nuestra familia. ¡Qué rápido!'],
  ['camilo', 'Incluso está Chester. Y gracias a Dios que tuvieron que poner a mi mamita en una jaula porque es un zombie.'],
  ['mariana', 'Sí. Imagina: cuarentena con todo este poco de gente.'],
  ['camilo', 'Al menos tenemos internet, agua caliente y play.'],
  ['mariana', 'Y comida ilimitada.'],
];

const NOTICIAS = [
  ['estudio', 'ÚLTIMA HORA', 'Buenas noches. Han pasado dos años desde el brote en la Universidad Icesi, causado por los de Química.'],
  ['mundo', 'CUARENTENA TOTAL', 'El mundo volvió a encerrarse en una cuarentena total. Muchas personas se convirtieron en zombies.'],
  ['cristo', 'UNA LUZ DE ESPERANZA', 'Hoy podemos anunciarlo: la cura ya llegó. Todas las personas que fueron zombies podrán ser ellas mismas de nuevo.'],
  ['estudio', 'EL MUNDO DESPIERTA', 'Tomará tiempo... pero todo volverá a la normalidad.'],
];

// La última escena va en burbujas; la frase larga se reparte en tres.
const EN_EL_SOFA = [
  ['mariana', '¿Dónde estará Stuart?'],
  ['camilo', 'Con sus amigos pingüinos.'],
  ['mariana', 'Te amo mucho, amor. Un apocalipsis zombie mundial'],
  ['mariana', 'y estar confinados 2 años en la mansión de Soto en las montañas'],
  ['mariana', 'fue lo mejor que me ha pasado, porque estaba contigo.'],
  ['mariana', 'Te amo mucho, amore.'],
  ['camilo', 'Yo también.'],
  ['mariana', 'Yo más.'],
];

export default class EscenaFinal extends Phaser.Scene {
  constructor() {
    super('Final');
  }

  preload() {
    for (const n of ['mariana', 'camilo']) {
      this.load.spritesheet(n, `assets/personajes/${n}_caminar.png`, { frameWidth: 32, frameHeight: 32 });
    }
    this.load.spritesheet('abuela', 'assets/personajes/abuela.png', { frameWidth: 248, frameHeight: 265 });
    this.load.spritesheet('beso', 'assets/personajes/beso.png', { frameWidth: 46, frameHeight: 59 });
  }

  create() {
    this.cameras.main.setOrigin(0, 0).setZoom(3);
    this.esperando = null;
    this.apagarMusica = null;
    this.input.keyboard.on('keydown-ENTER', (e) => {
      if (!e.repeat && this.esperando && this.time.now > this.esperando.desde) this.seguir();
    });
    this.events.once('shutdown', () => this.callarMusica());
    for (const n of ['mariana', 'camilo']) {
      if (!this.anims.exists('final-' + n)) {
        this.anims.create({ key: 'final-' + n, frames: this.anims.generateFrameNumbers(n, { start: 0, end: 3 }), frameRate: 9, repeat: -1 });
      }
    }
    this.llegada();
  }

  escenario(fondo) {
    this.tweens.killAll();
    this.time.removeAllEvents();
    this.children.removeAll(true);
    this.cameras.main.setZoom(3).setScroll(0, 0);
    this.add.image(0, 0, fondo).setOrigin(0).setDepth(-10);
    this.cameras.main.fadeIn(700, 0, 0, 0);
  }

  irA(siguiente, espera = 500) {
    this.time.delayedCall(espera, () => {
      this.cameras.main.fadeOut(700, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', siguiente);
    });
  }

  letrero(y, texto, tam, color = '#ffd54a') {
    return this.add.text(ANCHO / 2, y, texto, { fontFamily: 'monospace', fontSize: `${tam}px`, color, resolution: 3, align: 'center' })
      .setOrigin(0.5).setBackgroundColor('#000000bb').setPadding(5, 2, 5, 2).setDepth(900);
  }

  // Conversación con el cuadro de abajo, frase por frase.
  conversar(lineas, despues) {
    const charla = crearCharla(this);
    const decir = (i) => {
      this.charla = charla;
      if (i >= lineas.length) {
        charla.cerrar();
        despues();
        return;
      }
      charla.decir(lineas[i][0], lineas[i][1], () => decir(i + 1));
    };
    decir(0);
  }

  // Burbujas sobre la cabeza de quien habla.
  enGlobos(lineas, despues, i = 0) {
    if (i >= lineas.length) {
      despues();
      return;
    }
    const [quien, frase] = lineas[i];
    sonar('voz');
    const globo = globoPixel(this, frase).setPosition(quien === 'mariana' ? 150 : 244, 84).setScale(0).setDepth(30);
    this.tweens.add({ targets: globo, scale: ESCALA_GLOBO, duration: 200, ease: 'Back.easeOut' });
    const pista = this.letrero(212, `${quien === 'mariana' ? 'Mariana' : 'Camilo'}: pulsa Enter ↵`, 7);
    this.esperar(() => {
      globo.destroy();
      pista.destroy();
      this.enGlobos(lineas, despues, i + 1);
    }, 600000);
  }

  // Toby, Chester y Pancracio.
  mascotas(sitios, escala) {
    for (const [nombre, x, y] of sitios) {
      const s = this.add.image(x, y, mascota(this, nombre)).setOrigin(0.5, 1).setScale(escala).setDepth(12);
      this.tweens.add({ targets: s, y: y - 4, duration: 240, yoyo: true, repeat: -1, repeatDelay: Phaser.Math.Between(600, 1600) });
      this.add.text(x, y - s.displayHeight - 7, nombre[0].toUpperCase() + nombre.slice(1), { fontFamily: 'monospace', fontSize: '7px', color: '#ffffff', resolution: 3, stroke: '#000000', strokeThickness: 2 })
        .setOrigin(0.5).setDepth(13);
    }
  }

  // 1) Llegan a la mansión y las mascotas los reciben.
  llegada() {
    this.escenario(fondoMansion(this));
    this.mascotas([['toby', 50, 215], ['chester', 100, 215], ['pancracio', 142, 214]], 1.1);
    [['mariana', 210], ['camilo', 250]].forEach(([n, x], i) => {
      const s = this.add.sprite(420 + i * 30, 214, n, 0).setOrigin(0.5, 30 / 32).setScale(2.2).setDepth(11);
      s.play('final-' + n);
      this.tweens.add({ targets: s, x, duration: 3600, onUpdate: () => sonar('paso', 260), onComplete: () => s.stop().setFrame(0) });
    });
    this.time.delayedCall(1200, () => this.letrero(20, 'El refugio en las montañas', 11));
    this.irA(() => this.enLaCasa(), 6200);
  }

  // 2) Ya instalados: Mariana y Camilo conversan.
  enLaCasa() {
    this.escenario(fondoRefugio(this));
    this.add.sprite(350, 172, 'abuela', 0).setOrigin(0.5, 1).setScale(0.36).setTint(0x9fd08a).setDepth(5);
    this.add.image(350, 176, jaula(this)).setOrigin(0.5, 1).setDepth(6);
    this.add.sprite(70, 178, 'mariana', 0).setOrigin(0.5, 30 / 32).setScale(3.8).setFlipX(true).setDepth(10);
    this.add.sprite(168, 178, 'camilo', 0).setOrigin(0.5, 30 / 32).setScale(3.8).setDepth(10);
    this.mascotas([['toby', 232, 178], ['chester', 286, 178]], 1.45);
    this.mascotas([['pancracio', 22, 178]], 1.7);
    this.time.delayedCall(900, () => this.conversar(EN_LA_CASA, () => this.irA(() => this.noticiero(), 700)));
  }

  // 3) Dos años después: el mismo presentador del principio.
  noticiero() {
    for (const nombre of ['estudio', 'mundo', 'cristo']) {
      const clave = 'noticia-' + nombre;
      if (this.textures.exists(clave)) continue;
      const t = this.textures.createCanvas(clave, ANCHO, ALTO);
      FONDOS[nombre](pincel(t.getContext()));
      t.refresh();
    }
    this.escenario('noticia-estudio');
    this.cameras.main.resetFX();
    const negro = this.add.rectangle(0, 0, ANCHO, ALTO, 0x000000).setOrigin(0).setDepth(950);
    const aviso = this.letrero(ALTO / 2, '2 años después...', 16, '#ffffff').setDepth(960);
    sonar('aviso');
    this.time.delayedCall(2600, () => {
      negro.destroy();
      aviso.destroy();
      this.apagarMusica = musicaNoticiero();
      this.transmitir();
    });
  }

  transmitir() {
    const texto = (x, y, t, tam, color, extra = {}) =>
      this.add.text(x, y, t, { fontFamily: 'Consolas, monospace', fontSize: `${tam}px`, color, resolution: 3, ...extra }).setDepth(6);
    const fondo = this.add.image(0, 0, 'noticia-estudio').setOrigin(0).setDepth(0);
    const boca = this.add.rectangle(129, 92, 15, 2, 0x6a2020).setOrigin(0).setDepth(1);
    this.add.rectangle(8, 8, 74, 14, 0xc4202c).setOrigin(0).setDepth(5);
    texto(14, 10, 'NOTICIAS 24', 9, '#ffffff', { fontStyle: 'bold' });
    texto(ANCHO - 8, 9, '● EN VIVO', 9, '#ff4a50', { fontStyle: 'bold', backgroundColor: '#000000', padding: { x: 3, y: 1 } }).setOrigin(1, 0);
    this.add.rectangle(0, 165, 230, 14, 0xc4202c).setOrigin(0).setDepth(5);
    const titular = texto(10, 167, '', 9, '#ffffff', { fontStyle: 'bold' });
    this.add.rectangle(0, 180, ANCHO, 45, 0x081030, 0.94).setOrigin(0).setDepth(5);
    const subtitulo = texto(10, 184, '', 10, '#ffffff', { wordWrap: { width: ANCHO - 20 }, lineSpacing: 2 });
    texto(ANCHO - 8, 212, 'Enter: seguir', 7, '#aaaaaa').setOrigin(1, 0);

    const contar = (i) => {
      if (i >= NOTICIAS.length) {
        this.callarMusica();
        this.irA(() => this.enElSofa(), 300);
        return;
      }
      const [imagen, encabezado, frase] = NOTICIAS[i];
      fondo.setTexture('noticia-' + imagen);
      boca.setVisible(imagen === 'estudio');
      titular.setText(encabezado);
      subtitulo.setText('');
      this.cameras.main.flash(200, 255, 255, 255);
      sonar('noticia');
      let letras = 0;
      const escribir = this.time.addEvent({
        delay: 32,
        repeat: frase.length - 1,
        callback: () => {
          subtitulo.setText(frase.slice(0, ++letras));
          boca.setSize(15, letras % 6 < 3 ? 6 : 2);
        },
      });
      this.esperar(() => {
        escribir.remove();
        contar(i + 1);
      }, 6500);
    };
    contar(0);
  }

  esperar(despues, auto) {
    const mia = (this.esperando = { despues, desde: this.time.now + 300 });
    this.time.delayedCall(DEMO ? 2500 : auto, () => this.esperando === mia && this.seguir());
  }

  seguir() {
    const e = this.esperando;
    this.esperando = null;
    if (e) e.despues();
  }

  callarMusica() {
    if (this.apagarMusica) this.apagarMusica();
    this.apagarMusica = null;
  }

  // 4) La cámara se aleja del televisor y se ven sus cabezas en el sofá.
  enElSofa() {
    this.escenario(fondoTele(this));
    this.add.image(200, 228, sofa(this)).setOrigin(0.5, 1).setDepth(8);
    this.add.image(150, 180, nuca(this, 'mariana')).setOrigin(0.5, 1).setDepth(7).setScale(1.7);
    this.add.image(244, 178, nuca(this, 'camilo')).setOrigin(0.5, 1).setDepth(7).setScale(1.7);
    const camara = this.cameras.main;
    camara.setZoom(3 * (400 / 170)).setScroll(115, 20); // solo la pantalla del televisor
    this.tweens.add({ targets: camara, zoom: 3, scrollX: 0, scrollY: 0, delay: 800, duration: 2600, ease: 'Sine.easeInOut' });
    this.time.delayedCall(3800, () => this.enGlobos(EN_EL_SOFA, () => this.irA(() => this.beso(), 400)));
  }

  // 5) El beso, y un corazón que tapa toda la pantalla.
  beso() {
    this.escenario(fondoTele(this));
    this.add.image(200, 232, sofa(this)).setOrigin(0.5, 1).setScale(1.15).setDepth(2);
    // Sentados: se les ve de la cintura para arriba y el cojín del sofá tapa lo demás.
    const pareja = this.add.sprite(200, 228, 'beso', 0).setOrigin(0.5, 1).setScale(3.2).setDepth(5).setCrop(0, 0, 46, 44);
    this.add.rectangle(200, 180, 290, 45, 0x94505c).setOrigin(0.5, 0).setDepth(5.5);
    this.add.rectangle(200, 186, 290, 39, 0x7b3b46).setOrigin(0.5, 0).setDepth(5.6);
    [[900, 1], [1700, 2], [2400, 3]].forEach(([ms, cuadro]) => this.time.delayedCall(ms, () => pareja.setFrame(cuadro)));
    this.time.delayedCall(1700, () => sonar('beso'));
    this.time.addEvent({
      delay: 260,
      repeat: 12,
      startAt: 0,
      callback: () => {
        const c = this.add.image(200 + Phaser.Math.Between(-60, 60), 110, corazon(this)).setScale(0.12).setDepth(6);
        this.tweens.add({ targets: c, y: 30, alpha: 0, duration: 1600, onComplete: () => c.destroy() });
      },
    });
    this.time.delayedCall(4600, () => {
      sonar('victoria');
      const grande = this.add.image(200, 108, corazon(this)).setScale(0).setDepth(20);
      this.tweens.add({
        targets: grande,
        scale: 13,
        duration: 1800,
        ease: 'Sine.easeIn',
        onComplete: () => {
          this.add.text(200, 108, 'FINAL', { fontFamily: 'monospace', fontSize: '40px', fontStyle: 'bold', color: '#ffffff', resolution: 3, stroke: '#7a1020', strokeThickness: 5 })
            .setOrigin(0.5).setDepth(21);
        },
      });
    });
  }
}
