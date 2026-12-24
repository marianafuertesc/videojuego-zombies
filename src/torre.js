// De la playa al helicóptero: dejan la barca, caminan al edificio, suben en ascensor
// conversando y en la terraza los espera el helicóptero que los lleva a las montañas.
import Phaser from 'phaser';
import { sonar } from './sonidos.js';
import { sotoLleno } from './selfie-soto.js';
import { crearCharla } from './charla.js';
import { fondoPlaya, fondoEdificio, fondoAscensor, fondoTerraza, fondoMontanas, helicoptero } from './torre-arte.js';

const ANCHO = 400;
const ORDEN = ['soto', 'mariana', 'camilo'];
const IGUALAR = 28.5 / 44; // el dibujo de Soto es más alto: así los tres miden lo mismo

const CHARLA = [
  ['soto', 'Perdón por nunca haberles dicho esto. Estaría traicionando a mi país.'],
  ['ambos', 'No lo puedo creer.'],
  ['mariana', 'Soto, ¿y por qué comías tantas veces en Central?'],
  ['soto', 'Porque sí, ¿por qué no?'],
  ['camilo', 'Soto, yo siempre supe que había algo en ti.'],
  ['mariana', 'Sí, ajá.'],
  ['soto', 'Esto no es importante ahora. El helicóptero nos llevará a un refugio y puedo mandar la orden para que venga toda su familia.'],
  ['ambos', '¡Te amamos, Soto!'],
  ['ambos', 'Gracias, reyes de donde sea el país que viene Soto, por rescatarnos.'],
];

export default class EscenaTorre extends Phaser.Scene {
  constructor() {
    super('Torre');
  }

  preload() {
    for (const n of ['mariana', 'camilo']) {
      this.load.spritesheet(n, `assets/personajes/${n}_caminar.png`, { frameWidth: 32, frameHeight: 32 });
    }
    this.load.spritesheet('soto', 'assets/personajes/soto.png', { frameWidth: 24, frameHeight: 47 });
  }

  create() {
    this.cameras.main.setOrigin(0, 0).setZoom(3);
    this.charla = null;
    const hoja = sotoLleno(this);
    for (const n of ORDEN) {
      if (!this.anims.exists('torre-' + n)) {
        const [textura, start, end] = n === 'soto' ? [hoja, 1, 4] : [n, 0, 3];
        this.anims.create({ key: 'torre-' + n, frames: this.anims.generateFrameNumbers(textura, { start, end }), frameRate: 9, repeat: -1 });
      }
    }
    this.playa();
  }

  // Borra lo anterior y pone un fondo nuevo.
  escenario(fondo) {
    this.tweens.killAll();
    this.children.removeAll(true);
    this.fondo = this.add.image(0, 0, fondo).setOrigin(0).setDepth(-10);
    this.gente = {};
    this.cameras.main.fadeIn(700, 0, 0, 0);
  }

  irA(siguiente, espera = 500) {
    this.time.delayedCall(espera, () => {
      this.cameras.main.fadeOut(600, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', siguiente);
    });
  }

  letrero(y, texto, tam) {
    return this.add.text(ANCHO / 2, y, texto, { fontFamily: 'monospace', fontSize: `${tam}px`, color: '#ffd54a', resolution: 3 })
      .setOrigin(0.5).setBackgroundColor('#000000bb').setPadding(5, 2, 5, 2).setDepth(900);
  }

  persona(nombre, x, y, escala) {
    const soto = nombre === 'soto';
    const s = this.add.sprite(x, y, soto ? sotoLleno(this) : nombre, 0)
      .setOrigin(0.5, soto ? 1 : 30 / 32)
      .setScale(escala * (soto ? IGUALAR : 1))
      .setDepth(10);
    this.gente[nombre] = s;
    this.mirar(nombre, true);
    return s;
  }

  // En su dibujo Soto mira a la derecha y ustedes a la izquierda.
  mirar(nombre, derecha) {
    this.gente[nombre].setFlipX(nombre === 'soto' ? !derecha : derecha);
  }

  // Camina por una lista de puntos [x, y, segundos].
  caminar(nombre, puntos, espera, despues) {
    const s = this.gente[nombre];
    const paso = (i) => {
      if (i >= puntos.length) {
        s.stop().setFrame(0);
        if (despues) despues();
        return;
      }
      const [x, y, seg] = puntos[i];
      this.mirar(nombre, x >= s.x);
      this.tweens.add({ targets: s, x, y, duration: seg * 1000, onUpdate: () => sonar('paso', 260), onComplete: () => paso(i + 1) });
    };
    this.time.delayedCall(espera, () => {
      s.setVisible(true).play('torre-' + nombre);
      paso(0);
    });
  }

  // 1) La barca llega a la playa, se bajan y van por el camino hasta el muelle.
  playa() {
    this.escenario(fondoPlaya(this));
    // La barca: un casco de madera.
    const barca = this.add.graphics().setDepth(12);
    barca.fillStyle(0x8a5229).fillPoints([{ x: -46, y: 0 }, { x: 46, y: 0 }, { x: 34, y: 16 }, { x: -34, y: 16 }], true);
    barca.fillStyle(0xc98a4b).fillRect(-48, -3, 96, 4);
    barca.setPosition(-80, 154).setScale(1.5);
    const viajeros = ORDEN.map((n, i) => this.persona(n, -40 - i * 36, 168, 2.9));
    this.tweens.add({ targets: barca, x: 72, duration: 2200, ease: 'Sine.easeOut' });
    viajeros.forEach((s, i) => this.tweens.add({ targets: s, x: 104 - i * 36, duration: 2200, ease: 'Sine.easeOut' }));
    ORDEN.forEach((n, i) => {
      this.caminar(n, [[104, 196, 0.6], [268, 195, 2.2], [286, 184, 0.4], [430, 184, 1.8]], 2500 + i * 700, () => {
        if (n === 'camilo') this.irA(() => this.edificio(), 200);
      });
    });
  }

  // 2) El edificio altísimo: la vista sube hasta la punta, baja, y entran.
  edificio() {
    this.escenario(fondoEdificio(this));
    const abajo = 225 - 560;
    this.fondo.y = abajo;
    ORDEN.forEach((n) => this.persona(n, -40, 216, 2.6).setVisible(false));
    this.tweens.add({
      targets: this.fondo, y: 0, delay: 600, duration: 2600, hold: 700, yoyo: true, ease: 'Sine.easeInOut',
      onComplete: () => {
        ORDEN.forEach((n, i) => {
          this.caminar(n, [[250, 214, 2.4]], i * 600, () => {
            sonar('puerta');
            this.tweens.add({ targets: this.gente[n], alpha: 0, duration: 250 });
            if (n === 'camilo') this.irA(() => this.ascensor(), 500);
          });
        });
      },
    });
  }

  // 3) En el ascensor: presionan el último piso y conversan mientras sube.
  ascensor() {
    this.escenario(fondoAscensor(this));
    this.piso = this.add.text(200, 23, '1', { fontFamily: 'monospace', fontSize: '12px', color: '#ff6a5a', resolution: 3 }).setOrigin(0.5);
    const sitios = { soto: 322, mariana: 90, camilo: 170 };
    ORDEN.forEach((n) => this.persona(n, sitios[n], 182, 4));
    this.mirar('soto', false);
    this.time.delayedCall(1200, () => {
      sonar('interruptor');
      this.add.rectangle(312, 68, 8, 8, 0xffd54a).setDepth(1);
      const aviso = this.letrero(100, 'Último piso: 20', 10);
      this.time.delayedCall(1300, () => {
        aviso.destroy();
        sonar('motorEnciende');
        this.charla = crearCharla(this);
        this.charlar(0);
      });
    });
  }

  charlar(i) {
    // El piso va subiendo a medida que hablan.
    const meta = Math.min(20, 1 + Math.round((19 * i) / CHARLA.length));
    this.tweens.addCounter({ from: Number(this.piso.text), to: meta, duration: 1200, onUpdate: (t) => this.piso.setText(String(Math.round(t.getValue()))) });
    if (i >= CHARLA.length) {
      this.charla.cerrar();
      this.time.delayedCall(1500, () => this.abrirPuertas());
      return;
    }
    const [quien, frase] = CHARLA[i];
    this.charla.decir(quien, frase, () => this.charlar(i + 1));
  }

  abrirPuertas() {
    sonar('bip');
    this.add.rectangle(200, 111, 136, 146, 0xbfe6ff).setDepth(1); // la luz del día
    const hojas = [166, 234].map((x) => this.add.rectangle(x, 111, 68, 146, 0xaab3bf).setStrokeStyle(2, 0x3a414b).setDepth(2));
    this.tweens.add({ targets: hojas[0], x: 112, scaleX: 0.15, duration: 900 });
    this.tweens.add({ targets: hojas[1], x: 288, scaleX: 0.15, duration: 900 });
    this.irA(() => this.terraza(), 1300);
  }

  // Helicóptero con su aspa girando.
  nave(x, y) {
    const cuerpo = this.add.image(0, 0, helicoptero(this));
    const aspa = this.add.rectangle(16, -30, 140, 3, 0x2a3038);
    this.tweens.add({ targets: aspa, scaleX: 0.12, duration: 90, yoyo: true, repeat: -1 });
    return this.add.container(x, y, [cuerpo, aspa]).setDepth(8);
  }

  // 4) La terraza: caminan hasta el helicóptero y se suben.
  terraza() {
    this.escenario(fondoTerraza(this));
    const heli = this.nave(300, 146).setScale(1.25);
    sonar('motorEnciende');
    ORDEN.forEach((n) => this.persona(n, 40, 196, 2.9).setVisible(false));
    ORDEN.forEach((n, i) => {
      this.caminar(n, [[150, 204, 1.4], [292, 190, 1.6]], 900 + i * 700, () => {
        sonar('recoger');
        this.tweens.add({ targets: this.gente[n], y: 172, alpha: 0, duration: 350 }); // se sube
        if (n === 'camilo') this.time.delayedCall(900, () => this.despegar(heli));
      });
    });
  }

  despegar(heli) {
    sonar('motorEnciende');
    this.cameras.main.shake(900, 0.004);
    this.tweens.add({ targets: heli, y: 60, duration: 2200, ease: 'Sine.easeIn', onComplete: () => this.irA(() => this.vuelo(), 100) });
  }

  // 5) Ya es de día: el helicóptero se va volando hacia las montañas.
  vuelo() {
    this.escenario(fondoMontanas(this));
    const heli = this.nave(-90, 150);
    sonar('motorEnciende');
    this.tweens.add({ targets: heli, x: 120, y: 80, duration: 2600, ease: 'Sine.easeOut' });
    this.tweens.add({ targets: heli, x: 262, y: 108, scale: 0.1, delay: 2600, duration: 6000, ease: 'Sine.easeInOut' });
    this.time.addEvent({ delay: 900, repeat: 7, callback: () => sonar('vibra') });
    this.time.delayedCall(8800, () => {
      sonar('victoria');
      this.irA(() => this.scene.start('Final'), 600);
    });
  }
}
