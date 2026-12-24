// El viaje en el MIO hasta donde Soto, visto desde el cielo. No se juega: es una animación.
// Empieza muy cerca del techo del bus, se aleja y lo sigue mientras voltea por la ciudad.
import Phaser from 'phaser';
import { sonar } from './sonidos.js';
import { perfilDeSoto, sotoLleno } from './selfie-soto.js';

const ANCHO = 1500; // tamaño de la ciudad
const ALTO = 950;
const DURACION = 38000; // ms que dura el recorrido
const VAGON = 34; // largo de cada vagón visto desde arriba
const PASO = 39; // distancia entre un vagón y el siguiente

// Las esquinas por donde pasa el bus, desde el KFC hasta la casa de Soto.
const RUTA = [
  [90, 820], [460, 820], [460, 560], [220, 560], [220, 250], [660, 250], [660, 470],
  [930, 470], [930, 760], [1280, 760], [1280, 300], [1380, 300],
];

// La moto de Soto, vista de lado.
export function crearMoto(escena) {
  if (escena.textures.exists('moto-soto')) return 'moto-soto';
  const c = escena.textures.createCanvas('moto-soto', 28, 17);
  const g = c.getContext();
  const r = (color, x, y, w, h) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  const rueda = (x) => {
    r('#17121c', x + 2, 9, 4, 8);
    r('#17121c', x, 11, 8, 4);
    r('#17121c', x + 1, 10, 6, 6);
    r('#b9bcc6', x + 3, 12, 2, 2);
  };
  rueda(0);
  rueda(20);
  r('#8a8f9c', 4, 11, 12, 2); // el exhosto
  r('#17121c', 7, 7, 14, 6);
  r('#c8323c', 8, 8, 12, 3); // carrocería roja
  r('#c8323c', 13, 5, 7, 3); // el tanque
  r('#e8646c', 14, 5, 4, 1);
  r('#17121c', 5, 5, 9, 3); // la silla
  r('#c8323c', 2, 6, 4, 2);
  r('#3a3a46', 10, 11, 7, 3); // el motor
  r('#8a8f9c', 21, 3, 2, 9); // la horquilla
  r('#17121c', 19, 2, 5, 2); // el manubrio
  r('#ffe680', 23, 4, 2, 3); // la farola
  c.refresh();
  return 'moto-soto';
}

export default class EscenaViajeMio extends Phaser.Scene {
  constructor() {
    super('ViajeMio');
  }

  preload() {
    this.load.spritesheet('soto', 'assets/personajes/soto.png', { frameWidth: 24, frameHeight: 47 });
  }

  create() {
    this.mundo = this.add.layer();
    this.pantalla = this.add.layer(); // letreros: no se acercan ni se mueven
    this.camino = this.hacerCamino();
    this.ciudad();
    this.zombisDeLaCalle();
    this.hacerBus();
    this.casaDeSoto();

    const camara = this.cameras.main;
    camara.setBounds(0, 0, ANCHO, ALTO).setZoom(10).fadeIn(700, 0, 0, 0);
    camara.ignore(this.pantalla);
    this.letrero = this.cameras.add(0, 0, camara.width, camara.height).setOrigin(0, 0).setZoom(3);
    this.letrero.ignore(this.mundo);

    this.titulo = this.escribir(200, 16, 'Camino a donde Soto...', 10, '#ffd54a');
    this.avance = { s: PASO * 2 };
    this.llego = false;
    this.ponerBus(this.avance.s);
    camara.centerOn(this.frente.x, this.frente.y);

    this.tweens.add({ targets: camara, zoom: 2.6, delay: 900, duration: 4000, ease: 'Sine.easeInOut' });
    this.time.delayedCall(900, () => {
      sonar('puerta');
      this.tweens.add({ targets: this.avance, s: this.camino.largo, duration: DURACION, ease: 'Sine.easeInOut', onComplete: () => this.llegar() });
    });
  }

  escribir(x, y, texto, tam, color) {
    const t = this.add.text(x, y, texto, { fontFamily: 'monospace', fontSize: `${tam}px`, color, resolution: 3, align: 'center' })
      .setOrigin(0.5).setBackgroundColor('#000000bb').setPadding(5, 2, 5, 2);
    this.pantalla.add(t);
    return t;
  }

  // La ruta con las esquinas redondeadas, y cómo saber dónde queda cada distancia.
  hacerCamino() {
    const camino = new Phaser.Curves.Path(RUTA[0][0], RUTA[0][1]);
    const R = 34; // qué tan abierta es cada curva
    for (let i = 1; i < RUTA.length - 1; i++) {
      const [a, b, c] = [RUTA[i - 1], RUTA[i], RUTA[i + 1]];
      const hacia = (p) => {
        const d = Math.hypot(p[0] - b[0], p[1] - b[1]);
        return [b[0] + ((p[0] - b[0]) * R) / d, b[1] + ((p[1] - b[1]) * R) / d];
      };
      const entra = hacia(a);
      const sale = hacia(c);
      camino.lineTo(entra[0], entra[1]);
      camino.quadraticBezierTo(sale[0], sale[1], b[0], b[1]);
    }
    camino.lineTo(RUTA.at(-1)[0], RUTA.at(-1)[1]);
    const puntos = camino.getSpacedPoints(1200);
    const largo = camino.getLength();
    return {
      largo,
      puntos,
      en: (s) => {
        const i = Phaser.Math.Clamp((s / largo) * 1200, 0, 1199.999);
        const [p, q] = [puntos[Math.floor(i)], puntos[Math.floor(i) + 1]];
        const f = i % 1;
        return { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f, angulo: Math.atan2(q.y - p.y, q.x - p.x) };
      },
    };
  }

  // Toda la ciudad se pinta una sola vez en un lienzo.
  ciudad() {
    if (this.textures.exists('ciudad-mio')) this.textures.remove('ciudad-mio');
    const lienzo = this.textures.createCanvas('ciudad-mio', ANCHO, ALTO);
    const g = lienzo.getContext();
    const azar = new Phaser.Math.RandomDataGenerator(['mio']);
    const r = (color, x, y, w, h) => {
      g.fillStyle = color;
      g.fillRect(Math.round(x), Math.round(y), w, h);
    };
    r('#6f9a58', 0, 0, ANCHO, ALTO); // pasto
    for (let i = 0; i < 2600; i++) r(azar.pick(['#679150', '#78a561']), azar.between(0, ANCHO), azar.between(0, ALTO), 3, 2);

    // Las otras calles.
    const calle = (x, y, w, h) => {
      r('#b9b3a8', x - (w < h ? 5 : 0), y - (w < h ? 0 : 5), w + (w < h ? 10 : 0), h + (w < h ? 0 : 10));
      r('#4a4852', x, y, w, h);
      for (let d = 6; d < Math.max(w, h); d += 18) r('#d9d4c4', w > h ? x + d : x + w / 2 - 1, w > h ? y + h / 2 - 1 : y + d, w > h ? 8 : 2, w > h ? 2 : 8);
    };
    for (const y of [120, 390, 660, 890]) calle(0, y - 14, ANCHO, 28);
    for (const x of [120, 340, 560, 800, 1090, 1420]) calle(x - 14, 0, 28, ALTO);

    // El río, con su orilla.
    const rio = (color, grosor) => {
      g.strokeStyle = color;
      g.lineWidth = grosor;
      g.beginPath();
      g.moveTo(-20, 680);
      g.bezierCurveTo(400, 700, 500, 320, 800, 350);
      g.bezierCurveTo(1100, 380, 1100, 130, 1520, 150);
      g.stroke();
    };
    rio('#c9bd8e', 56);
    rio('#4f8fbe', 42);
    rio('#62a3cf', 16);

    // Puntos cercanos a la ruta del bus: ahí no van edificios.
    const libre = (x, y, w, h, margen) =>
      this.camino.puntos.every((p) => p.x < x - margen || p.x > x + w + margen || p.y < y - margen || p.y > y + h + margen);

    // Edificios y árboles en lo que quedó libre.
    const techos = ['#c2694a', '#9a9ea8', '#d9b25c', '#7d8c9c', '#b9584a', '#d8d2c4'];
    const pintado = () => g.getImageData(0, 0, ANCHO, ALTO).data;
    const suelo = pintado();
    const esPasto = (x, y) => suelo[(y * ANCHO + x) * 4 + 1] > 130 && suelo[(y * ANCHO + x) * 4] < 140 && suelo[(y * ANCHO + x) * 4 + 2] < 110;
    const despejado = (x, y, w, h) => {
      for (let i = x; i <= x + w; i += 6) for (let j = y; j <= y + h; j += 6) if (i < ANCHO && j < ALTO && !esPasto(i, j)) return false;
      return true;
    };
    for (let y = 8; y < ALTO - 50; y += 44) {
      for (let x = 8; x < ANCHO - 50; x += 46) {
        const [w, h] = [azar.between(26, 38), azar.between(24, 34)];
        const [bx, by] = [x + azar.between(0, 8), y + azar.between(0, 8)];
        if (!despejado(bx, by, w + 6, h + 6) || !libre(bx, by, w, h, 34)) continue;
        if (azar.frac() < 0.25) {
          for (let i = 0; i < 5; i++) {
            const [ax, ay] = [bx + azar.between(4, w - 4), by + azar.between(4, h - 4)];
            r('#3c5a32', ax - 5, ay - 3, 12, 10);
            r('#4f7a3c', ax - 6, ay - 6, 11, 10);
            r('#66964a', ax - 4, ay - 5, 5, 4);
          }
          continue;
        }
        r('rgba(20,20,30,0.35)', bx + 6, by + 6, w, h); // sombra
        const techo = azar.pick(techos);
        r('#2a2430', bx - 1, by - 1, w + 2, h + 2);
        r(techo, bx, by, w, h);
        r('rgba(255,255,255,0.25)', bx, by, w, 3);
        r('#5a5a66', bx + 5, by + 7, 7, 6);
        if (azar.frac() < 0.12) {
          // Algunos todavía se están quemando.
          r('#2a1c18', bx + 8, by + 6, 16, 14);
          r('#e8742c', bx + 11, by + 9, 9, 8);
          r('#ffd04a', bx + 14, by + 11, 4, 4);
          r('rgba(60,60,66,0.55)', bx + 16, by - 8, 12, 12);
          r('rgba(90,90,96,0.4)', bx + 22, by - 18, 14, 12);
        }
      }
    }

    // La avenida por donde va el MIO.
    const avenida = (color, grosor, rayas) => {
      g.strokeStyle = color;
      g.lineWidth = grosor;
      g.lineJoin = 'round';
      g.setLineDash(rayas || []);
      g.beginPath();
      this.camino.puntos.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
      g.stroke();
      g.setLineDash([]);
    };
    avenida('#b9b3a8', 50);
    avenida('#3f3d48', 40);
    avenida('#e0b53a', 1.5, [10, 9]);

    // Carros abandonados a los lados.
    for (let s = 120; s < this.camino.largo - 100; s += azar.between(90, 170)) {
      const p = this.camino.en(s);
      const lado = azar.pick([-15, 15]);
      g.save();
      g.translate(p.x - Math.sin(p.angulo) * lado, p.y + Math.cos(p.angulo) * lado);
      g.rotate(p.angulo + azar.realInRange(-0.5, 0.5));
      r('#17121c', -8, -5, 16, 10);
      r(azar.pick(['#d8c23a', '#7a4ea0', '#4f9a5a', '#c84a3a']), -7, -4, 14, 8);
      r('#8fc4ee', 1, -3, 3, 6);
      g.restore();
    }
    lienzo.refresh();
    this.mundo.add(this.add.image(0, 0, 'ciudad-mio').setOrigin(0));
  }

  // Zombis vistos desde arriba: caminan de a poquitos y salen volando si el bus los toca.
  zombisDeLaCalle() {
    if (!this.textures.exists('zombi-arriba')) {
      const c = this.textures.createCanvas('zombi-arriba', 9, 9);
      const g = c.getContext();
      const r = (color, x, y, w, h) => {
        g.fillStyle = color;
        g.fillRect(x, y, w, h);
      };
      r('#17121c', 0, 2, 9, 5);
      r('#6a5a7a', 1, 3, 7, 3);
      r('#17121c', 2, 1, 5, 7);
      r('#8fb37a', 3, 2, 3, 5);
      r('#4a3428', 3, 2, 2, 5);
      r('#8fb37a', 7, 1, 2, 2);
      r('#8fb37a', 7, 6, 2, 2);
      c.refresh();
    }
    const azar = new Phaser.Math.RandomDataGenerator(['zombis']);
    this.calle = [];
    for (let s = 200; s < this.camino.largo - 140; s += azar.between(22, 60)) {
      const p = this.camino.en(s);
      const lado = azar.between(-22, 22);
      const z = this.add.image(p.x - Math.sin(p.angulo) * lado, p.y + Math.cos(p.angulo) * lado, 'zombi-arriba').setRotation(azar.angle() * Phaser.Math.DEG_TO_RAD);
      this.mundo.add(z);
      this.tweens.add({ targets: z, x: z.x + azar.between(-6, 6), y: z.y + azar.between(-6, 6), duration: azar.between(700, 1400), yoyo: true, repeat: -1 });
      this.calle.push(z);
    }
  }

  // Los tres vagones vistos desde arriba, con los acordeones grises.
  hacerBus() {
    const textura = (clave, frente) => {
      if (this.textures.exists(clave)) return;
      const c = this.textures.createCanvas(clave, VAGON, 18);
      const g = c.getContext();
      const r = (color, x, y, w, h) => {
        g.fillStyle = color;
        g.fillRect(x, y, w, h);
      };
      r('#0f1830', 0, 0, VAGON, 18);
      r('#1f55b8', 1, 1, VAGON - 2, 16);
      r('#3a78dc', 1, 2, VAGON - 2, 3);
      r('#c9d4e8', 5, 6, 9, 6); // rejillas del techo
      r('#c9d4e8', 18, 6, 9, 6);
      r('#8a98b4', 7, 8, 5, 2);
      r('#8a98b4', 20, 8, 5, 2);
      if (frente) {
        r('#9fd4f5', VAGON - 5, 3, 3, 12); // parabrisas
        r('#ffe680', VAGON - 2, 2, 1, 3);
        r('#ffe680', VAGON - 2, 13, 1, 3);
      }
      c.refresh();
    };
    textura('mio-arriba', false);
    textura('mio-arriba-frente', true);
    this.fuelles = [0, 1].map(() => this.add.rectangle(0, 0, 9, 14, 0x565660).setStrokeStyle(1, 0x1c1a24));
    this.vagones = ['mio-arriba-frente', 'mio-arriba', 'mio-arriba'].map((clave) => this.add.image(0, 0, clave));
    this.mundo.add([...this.fuelles, ...this.vagones]);
  }

  // Cada vagón va un poco más atrás por la misma ruta, así se dobla en las curvas.
  ponerBus(s) {
    this.vagones.forEach((v, i) => {
      const p = this.camino.en(s - i * PASO);
      v.setPosition(p.x, p.y).setRotation(p.angulo);
    });
    this.fuelles.forEach((f, i) => {
      const p = this.camino.en(s - i * PASO - PASO / 2);
      f.setPosition(p.x, p.y).setRotation(p.angulo);
    });
    this.frente = this.vagones[0];
  }

  casaDeSoto() {
    const [x, y] = [1380, 262];
    const g = this.add.graphics();
    g.fillStyle(0x17121c, 0.35).fillRect(x - 24, y - 40, 60, 44);
    g.fillStyle(0x2a2430).fillRect(x - 31, y - 49, 62, 46);
    g.fillStyle(0xf0e2c4).fillRect(x - 30, y - 48, 60, 44);
    g.fillStyle(0xc2503a).fillRect(x - 30, y - 48, 60, 22);
    g.fillStyle(0x5a3a2a).fillRect(x - 6, y - 18, 12, 14);
    this.soto = this.add.sprite(x + 10, y + 14, sotoLleno(this), 0).setOrigin(0.5, 1).setScale(0.75);

    // El mismo alfiler con su foto que salió en el mapa del celular.
    const pin = this.add.graphics();
    pin.fillStyle(0x17121c).fillTriangle(-11, -15, 11, -15, 0, 2).fillCircle(0, -24, 16);
    pin.fillStyle(0xe0332b).fillTriangle(-9, -15, 9, -15, 0, -1).fillCircle(0, -24, 14.5);
    const foto = this.add.image(0, -24, perfilDeSoto(this)).setDisplaySize(24, 24);
    const alfiler = this.add.container(x, y - 52, [pin, foto]);
    this.tweens.add({ targets: alfiler, y: alfiler.y - 7, duration: 420, yoyo: true, repeat: -1 });
    const moto = this.add.image(x - 11, y + 15, crearMoto(this)).setOrigin(0.5, 1);
    this.mundo.add([g, moto, this.soto, alfiler]);
  }

  llegar() {
    this.llego = true;
    sonar('victoria');
    this.soto.setFrame(6); // pulgar arriba
    this.titulo.setVisible(false);
    this.tweens.add({ targets: this.cameras.main, zoom: 3.8, duration: 1500, ease: 'Sine.easeInOut' });
    this.time.delayedCall(1200, () => this.escribir(200, 26, '¡Llegaron donde Soto!', 12, '#ffd54a'));
    // Y se baja a ver cómo se bajan del bus.
    this.time.delayedCall(3800, () => {
      this.cameras.main.fadeOut(700, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Llegada'));
    });
  }

  update(tiempo, delta) {
    this.ponerBus(this.avance.s);
    const camara = this.cameras.main;
    const meta = this.llego ? { x: 1360, y: 228 } : this.frente;
    const f = Math.min(1, delta / 220);
    const x = camara.midPoint.x + (meta.x - camara.midPoint.x) * f;
    const y = camara.midPoint.y + (meta.y - camara.midPoint.y) * f;
    camara.centerOn(x, y);

    // Los zombis que toca el bus salen volando.
    this.calle = this.calle.filter((z) => {
      if (Phaser.Math.Distance.Between(z.x, z.y, this.frente.x, this.frente.y) > 20) return true;
      this.tweens.killTweensOf(z);
      const lado = Math.sign(Math.sin(Math.atan2(z.y - this.frente.y, z.x - this.frente.x) - this.frente.rotation)) || 1;
      this.tweens.add({
        targets: z,
        x: z.x - Math.sin(this.frente.rotation) * lado * 26,
        y: z.y + Math.cos(this.frente.rotation) * lado * 26,
        angle: z.angle + 360,
        alpha: 0,
        duration: 500,
        onComplete: () => z.destroy(),
      });
      sonar('zombiMuere', 300);
      return false;
    });
  }
}
