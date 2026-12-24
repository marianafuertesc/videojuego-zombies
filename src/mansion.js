// La mansión de Soto: entran detrás de él, suben las escaleras y llegan a la sala.
import Phaser from 'phaser';
import { sonar } from './sonidos.js';
import { sotoLleno } from './selfie-soto.js';
import { fondoFachada, fondoVestibulo, fondoSala } from './mansion-arte.js';
import { crearCharla } from './charla.js';

const ANCHO = 400;
const PERSONAJES = ['soto', 'mariana', 'camilo']; // en el orden en que caminan
const SITIOS = { soto: 320, mariana: 70, camilo: 160 }; // dónde queda cada uno en la sala

// La conversación en la sala: quién habla y qué dice.
const CHARLA = [
  { quien: 'camilo', nombre: 'Camilo', texto: 'Soto, estábamos preocupados por ti, por la foto que nos enviaste.' },
  { quien: 'mariana', nombre: 'Mariana', texto: 'Sí, venimos de una.' },
  { quien: 'soto', nombre: 'Soto', texto: 'Oigannnn, estaba intentando rescatar a Debiet.' },
  { quien: 'ambos', nombre: 'Camilo y Mariana', texto: 'Soto, no.' },
  { quien: 'soto', nombre: 'Soto', texto: 'No se preocupen, no alcancé a llegar: ya era un zombie.' },
  { quien: 'camilo', nombre: 'Camilo', texto: 'Bien, bien.' },
  { quien: 'mariana', nombre: 'Mariana', texto: 'Soto, ¿cómo llegaste hasta acá? Hay muchos zombies.' },
  { quien: 'soto', nombre: 'Soto', texto: 'No es problema, mis guardaespaldas me cuidaron.' },
  { quien: 'camilo', nombre: 'Camilo', texto: '¿Cómo así que guardaespaldas?' },
  { quien: 'soto', nombre: 'Soto', texto: 'Tengo un secreto que contarles.' },
  { apagon: true },
  { quien: 'soto', nombre: 'Soto', texto: 'No se preocupen, aquí hay generador de energía.' },
  { luz: true },
  { quien: 'ambos', nombre: 'Camilo y Mariana', texto: '¿Cuál es el secreto, Soto?' },
  { quien: 'soto', nombre: 'Soto', texto: 'Ah, ¿verdad?' },
  { quien: 'soto', nombre: 'Soto', texto: 'No soy el que ustedes piensan. Soy el príncipe de Moscovia,' },
  { quien: 'soto', nombre: 'Soto', texto: 'y desde hace un año y medio estoy encubierto en Colombia por mi seguridad.' },
  { quien: 'soto', nombre: 'Soto', texto: 'En realidad soy multimillonario.' },
  { quien: 'ambos', nombre: 'Camilo y Mariana', texto: '¡¿QUÉ?!' },
  { quien: 'camilo', nombre: 'Camilo', texto: "Pa' mí que Soto es del Mossad." },
  { quien: 'soto', nombre: 'Soto', texto: 'Pero tengo un problema. Necesito llegar a un helicóptero al otro lado de la ciudad.' },
  { quien: 'soto', nombre: 'Soto', texto: 'Allá me recogerán y podremos ir todos a una casa segura en las montañas.' },
  { quien: 'soto', nombre: 'Soto', texto: 'Pero mi moto se dañó. Necesito ayuda.' },
  { quien: 'soto', nombre: 'Soto', texto: 'Mis guardaespaldas ahora son zombies.' },
  { quien: 'ambos', nombre: 'Camilo y Mariana', texto: 'Sí, pero ¿qué putas?' },
  { quien: 'mariana', nombre: 'Mariana', texto: 'Soto, no te creería si no estuviéramos aquí.' },
  { quien: 'camilo', nombre: 'Camilo', texto: 'Mano, ¿cómo nunca nos invitaste a tu casa?' },
  { quien: 'soto', nombre: 'Soto', texto: 'Oigan, ya.' },
  { quien: 'soto', nombre: 'Soto', texto: 'No tenemos tiempo.' },
];

export default class EscenaMansion extends Phaser.Scene {
  constructor() {
    super('Mansion');
  }

  preload() {
    for (const n of ['mariana', 'camilo']) {
      this.load.spritesheet(n, `assets/personajes/${n}_caminar.png`, { frameWidth: 32, frameHeight: 32 });
    }
    this.load.image('cuadro-sala', 'assets/niveles/mansion/cuadro.png');
    this.load.spritesheet('soto', 'assets/personajes/soto.png', { frameWidth: 24, frameHeight: 47 });
  }

  create() {
    this.fuente = null;
    this.cameras.main.setOrigin(0, 0).setZoom(3);
    const hoja = sotoLleno(this);
    for (const n of PERSONAJES) {
      if (!this.anims.exists('mansion-' + n)) {
        const [textura, start, end] = n === 'soto' ? [hoja, 1, 4] : [n, 0, 3];
        this.anims.create({ key: 'mansion-' + n, frames: this.anims.generateFrameNumbers(textura, { start, end }), frameRate: 9, repeat: -1 });
      }
    }
    this.afuera();
  }

  // Cambia de fondo y vuelve a poner a los tres.
  escenario(fondo) {
    this.tweens.killAll();
    if (this.fuente) this.fuente.remove();
    this.fuente = null;
    this.children.removeAll(true);
    this.add.image(0, 0, fondo).setOrigin(0).setDepth(-1000);
    this.gente = {};
    for (const n of PERSONAJES) {
      const s = this.add.sprite(-40, 0, n === 'soto' ? sotoLleno(this) : n, 0);
      s.setOrigin(0.5, n === 'soto' ? 1 : 30 / 32).setVisible(false);
      this.gente[n] = s;
    }
    this.cameras.main.fadeIn(700, 0, 0, 0);
  }

  letrero(y, texto, tam) {
    return this.add.text(ANCHO / 2, y, texto, { fontFamily: 'monospace', fontSize: `${tam}px`, color: '#ffd54a', resolution: 3 })
      .setOrigin(0.5).setBackgroundColor('#000000bb').setPadding(5, 2, 5, 2).setDepth(1000);
  }

  // Soto mira a la derecha en su dibujo; ustedes, a la izquierda.
  mirar(nombre, haciaDerecha) {
    this.gente[nombre].setFlipX(nombre === 'soto' ? !haciaDerecha : haciaDerecha);
  }

  // Camina por una lista de puntos [x, y, escala, segundos].
  recorrer(nombre, puntos, espera, despues) {
    const s = this.gente[nombre];
    const factor = nombre === 'soto' ? 0.72 : 1.11; // así los tres miden lo mismo
    const [x0, y0, e0] = puntos[0];
    s.setPosition(x0, y0).setScale(e0 * factor);
    const paso = (i) => {
      if (i >= puntos.length) {
        s.stop().setFrame(0);
        if (despues) despues();
        return;
      }
      const [x, y, escala, seg] = puntos[i];
      this.mirar(nombre, x > s.x);
      this.tweens.add({
        targets: s, x, y, scale: escala * factor, duration: seg * 1000,
        onUpdate: () => {
          s.setDepth(s.y); // el que está más abajo tapa al de atrás
          sonar('paso', 260);
        },
        onComplete: () => paso(i + 1),
      });
    };
    this.time.delayedCall(espera, () => {
      s.setVisible(true).setDepth(y0).play('mansion-' + nombre);
      paso(1);
    });
  }

  irA(siguiente, espera = 500) {
    this.time.delayedCall(espera, () => {
      this.cameras.main.fadeOut(600, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', siguiente);
    });
  }

  // 1) Caminan detrás de Soto hasta la puerta.
  afuera() {
    this.escenario(fondoFachada(this));
    const camino = [[-20, 210, 2, 0], [200, 208, 1.8, 3.2], [250, 196, 1.5, 0.9], [250, 181, 1.2, 0.7]];
    PERSONAJES.forEach((n, i) => {
      this.recorrer(n, camino, 500 + i * 800, () => {
        this.tweens.add({ targets: this.gente[n], alpha: 0, duration: 250 }); // entra
        if (n === 'camilo') this.irA(() => this.vestibulo(), 600);
      });
    });
    this.time.delayedCall(4200, () => sonar('puerta'));
  }

  // 2) El vestíbulo: rodean la piscina y suben la escalera de la izquierda.
  vestibulo() {
    this.escenario(fondoVestibulo(this));
    const camino = [[240, 250, 2.2, 0], [190, 212, 1.8, 1.4], [128, 196, 1.7, 1.2], [44, 96, 1.4, 3], [20, 88, 1.4, 0.7]];
    PERSONAJES.forEach((n, i) => {
      this.recorrer(n, camino, 900 + i * 900, () => {
        this.gente[n].setVisible(false);
        if (n === 'camilo') this.irA(() => this.sala());
      });
    });
    this.agua();
  }

  // Chorritos de la fuente.
  agua() {
    this.fuente = this.time.addEvent({
      delay: 70,
      loop: true,
      callback: () => {
        const lado = Phaser.Math.Between(-18, 18);
        const gota = this.add.rectangle(200, 128, 2, 2, 0xbfefff).setDepth(172);
        this.tweens.add({ targets: gota, x: 200 + lado, duration: 700 });
        this.tweens.add({ targets: gota, y: 118, duration: 250, ease: 'Sine.easeOut' });
        this.tweens.add({ targets: gota, y: 170, delay: 250, duration: 450, ease: 'Sine.easeIn', onComplete: () => gota.destroy() });
      },
    });
  }

  // 3) La sala: quedan de pie frente a Soto.
  sala() {
    this.escenario(fondoSala(this));
    this.textures.get('cuadro-sala').setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.add.image(200, 48.5, 'cuadro-sala').setDisplaySize(92, 65).setDepth(-999);
    PERSONAJES.forEach((n, i) => {
      const x = SITIOS[n];
      this.recorrer(n, [[-60, 222, 4.4, 0], [x, 222, 4.4, (x + 60) / 140]], 700 + i * 500, () => {
        if (n === 'soto') {
          this.mirar('soto', false); // se voltea hacia ustedes
          this.time.delayedCall(700, () => {
            this.charla = crearCharla(this);
            this.charlar(0);
          });
        }
      });
    });
  }

  charlar(i) {
    if (i >= CHARLA.length) {
      this.charla.cerrar();
      this.irA(() => this.salida(), 700);
      return;
    }
    if (CHARLA[i].apagon) {
      this.charla.cerrar(); // para que se vea cómo se va la luz
      this.apagon(() => this.charlar(i + 1));
      return;
    }
    if (CHARLA[i].luz) {
      this.charla.cerrar();
      this.encender(() => {
        this.charla = crearCharla(this);
        this.charlar(i + 1);
      });
      return;
    }
    const { quien, texto } = CHARLA[i];
    this.charla.decir(quien, texto, () => this.charlar(i + 1));
  }

  // Justo cuando va a contar el secreto, se va la luz: parpadea y todo queda a oscuras.
  apagon(despues) {
    const sombra = this.sombra = this.add.rectangle(0, 0, ANCHO, 225, 0x02010a).setOrigin(0).setDepth(950).setAlpha(0);
    [[500, 0.85], [650, 0], [850, 0.9], [950, 0.2], [1150, 0.95], [1230, 0.4], [1500, 0.96]].forEach(([ms, alfa]) => {
      this.time.delayedCall(ms, () => {
        sombra.setAlpha(alfa);
        if (alfa > 0.5) sonar('interruptor');
      });
    });
    this.time.delayedCall(1500, () => {
      sonar('explosion');
      this.cameras.main.shake(500, 0.008);
    });
    this.time.delayedCall(2500, () => {
      const aviso = this.letrero(100, '¡Se fue la luz!', 14);
      this.time.delayedCall(1800, () => {
        aviso.destroy();
        this.charla = crearCharla(this);
        despues();
      });
    });
  }

  // Prende el generador.
  encender(despues) {
    sonar('motorEnciende');
    this.tweens.add({ targets: this.sombra, alpha: 0, delay: 500, duration: 500, onStart: () => sonar('interruptor') });
    this.time.delayedCall(1300, () => {
      this.sombra.destroy();
      despues();
    });
  }

  // Bajan otra vez por las escaleras y salen por la puerta que da al río.
  salida() {
    this.escenario(fondoVestibulo(this));
    this.agua();
    const puerta = this.add.graphics().setDepth(1);
    const pintar = (abierta) => {
      puerta.clear().fillStyle(0xe3b84b).fillRect(6, 104, 42, 62);
      puerta.fillStyle(abierta ? 0x7fd0e8 : 0x4a2416).fillRect(9, 107, 36, 59);
      if (abierta) puerta.fillStyle(0x2b8fc4).fillRect(9, 144, 36, 22);
      else puerta.fillStyle(0xffe9a3).fillRect(38, 136, 3, 4);
    };
    pintar(false);
    this.time.delayedCall(2600, () => {
      sonar('puerta');
      pintar(true);
    });
    const camino = [[20, 88, 1.6, 0], [44, 96, 1.6, 0.5], [128, 196, 2, 2.4], [70, 192, 2, 0.9], [28, 166, 1.8, 0.8]];
    PERSONAJES.forEach((n, i) => {
      this.recorrer(n, camino, 500 + i * 700, () => {
        this.tweens.add({ targets: this.gente[n], alpha: 0, duration: 250 }); // sale
        if (n === 'camilo') this.irA(() => this.scene.start('Rio'), 600);
      });
    });
  }
}
