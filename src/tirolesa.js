// El cierre del Nivel 5: la tirolesa desde la ventana del piso 7 hasta KFC, vista desde
// atrás de ustedes (casi en primera persona). Pasan dos parques y dos calles.
//
// Es un "falso 3D", como la carretera del Nivel 3: cada cosa está a una distancia z, y
// entre más cerca, más grande y más abajo se ve.
import { ZOMBIS_DE_MARIANA, ZOMBIS_PIXEL_EXACTO } from './zombis-nuevos.js';
import Phaser from 'phaser';
import { sonar } from './sonidos.js';

const ANCHO = 400;
const ALTO = 225;
const ZOOM = 3;
const HORIZONTE = 80;
const LENTE = 100;
const DURACION = 16000; // ms que dura el viaje
const RECORRIDO = 213.4; // terminan bien cerquita del KFC // hasta dónde avanzan

// Los tramos del camino, en orden: [desde, hasta, qué hay]
const TRAMOS = [
  [-20, 14, 'conjunto'],
  [14, 62, 'parque1'],
  [62, 82, 'calle'],
  [82, 138, 'parque2'],
  [138, 158, 'calle'],
  [158, 320, 'plaza'],
];

export default class EscenaTirolesa extends Phaser.Scene {
  constructor() {
    super('Tirolesa');
  }

  preload() {
    for (const n of ['mariana', 'camilo']) {
      this.load.spritesheet(`${n}_poses`, `assets/personajes/${n}_poses.png`, { frameWidth: 32, frameHeight: 32 });
    }
    this.load.spritesheet('zombi', 'assets/personajes/zombi.png', { frameWidth: 34, frameHeight: 38 });
    for (const v of ZOMBIS_DE_MARIANA) {
      this.load.spritesheet(v, `assets/personajes/${v}.png`, { frameWidth: 48, frameHeight: 64 });
    }
  }

  create() {
    this.cameras.main.setOrigin(0, 0).setZoom(ZOOM).fadeIn(700, 0, 0, 0);
    this.crearTexturas();
    for (const n of ['mariana', 'camilo']) this.crearPasos(n);
    this.viaje = { d: 0, alto: 3.4, t: 0 };
    this.llegando = false;

    this.cielo();
    this.suelo = this.add.graphics().setDepth(1);
    this.cosas = [];
    this.sembrar();
    this.cables = this.add.graphics().setDepth(1500);
    this.viento = this.add.graphics().setDepth(1490);
    this.viajeros = [
      { nombre: 'mariana', x: 148, fase: 0 },
      { nombre: 'camilo', x: 252, fase: 1.7 },
    ].map((v) => ({
      ...v,
      s: this.add.sprite(v.x, 214, `${v.nombre}_poses`, 1).setOrigin(0.5, 30 / 32).setScale(3.4).setDepth(1600),
      arnes: this.add.graphics().setDepth(1601),
    }));
    this.ventana();

    sonar('tirolesa');
    this.time.delayedCall(DURACION / 2, () => sonar('tirolesa'));
    this.tweens.add({ targets: this.viaje, d: RECORRIDO, t: 1, duration: DURACION, ease: 'Sine.easeInOut', onComplete: () => this.aterrizar() });
    this.tweens.add({ targets: this.viaje, alto: 1.3, duration: DURACION, ease: 'Sine.easeIn' });
  }

  letras(x, y, texto, tam, color) {
    return this.add.text(x, y, texto, { fontFamily: 'monospace', fontSize: `${tam}px`, color, resolution: ZOOM, align: 'center' }).setOrigin(0.5);
  }

  // --- Los dibujos -------------------------------------------------------------------------
  crearTexturas() {
    const dibujar = (clave, ancho, alto, pintar) => {
      if (this.textures.exists(clave)) return;
      const c = this.textures.createCanvas(clave, ancho, alto);
      const g = c.getContext();
      const r = (color, x, y, w, h) => {
        g.fillStyle = color;
        g.fillRect(x, y, w, h);
      };
      const bola = (color, x, y, radio) => {
        g.fillStyle = color;
        g.beginPath();
        g.arc(x, y, radio, 0, Math.PI * 2);
        g.fill();
      };
      pintar(r, bola, g);
      c.refresh();
    };
    dibujar('t-arbol', 40, 52, (r, bola) => {
      r('#6b4a2e', 17, 30, 6, 22);
      bola('#356b32', 20, 20, 17);
      bola('#356b32', 10, 27, 10);
      bola('#356b32', 30, 27, 10);
      bola('#4f9446', 16, 14, 10);
      bola('#68ad56', 13, 11, 4);
    });
    dibujar('t-palma', 40, 60, (r) => {
      r('#8a6a42', 18, 16, 4, 44);
      for (const [x, y, w] of [[2, 14, 18], [20, 14, 18], [6, 6, 14], [20, 6, 14], [14, 2, 12], [0, 20, 8], [32, 20, 8]]) r('#3f8a45', x, y, w, 6);
    });
    dibujar('t-banca', 30, 16, (r) => {
      r('#8a5a32', 1, 2, 28, 4);
      r('#8a5a32', 1, 8, 28, 3);
      r('#3a3040', 4, 6, 3, 10);
      r('#3a3040', 23, 6, 3, 10);
    });
    dibujar('t-columpio', 40, 34, (r) => {
      r('#c0392b', 2, 0, 36, 3);
      r('#c0392b', 3, 0, 3, 34);
      r('#c0392b', 34, 0, 3, 34);
      for (const x of [12, 26]) {
        r('#2a2d36', x, 3, 1, 20);
        r('#2a2d36', x + 5, 3, 1, 20);
        r('#f2d04a', x - 1, 23, 8, 3);
      }
    });
    for (const [clave, pared, vidrio] of [['t-casa', '#c9a58a', '#3a3150'], ['t-torre', '#ecd9c6', '#7b739c'], ['t-ladrillo', '#a5553f', '#f5c563']]) {
      dibujar(clave, 40, 72, (r) => {
        r('#17121c', 0, 0, 40, 72);
        r(pared, 1, 1, 38, 71);
        for (let y = 6; y < 62; y += 13) for (let x = 5; x < 34; x += 12) r(vidrio, x, y, 8, 8);
      });
    }
    for (const [clave, color] of [['t-carro-rojo', '#c0392b'], ['t-carro-azul', '#2d6fb0'], ['t-carro-amarillo', '#e0b52e']]) {
      dibujar(clave, 40, 20, (r, bola) => {
        r('#17121c', 1, 7, 38, 9);
        r(color, 2, 8, 36, 7);
        r('#17121c', 9, 0, 21, 8);
        r(color, 10, 1, 19, 7);
        r('#bfe0f5', 12, 2, 7, 5);
        r('#bfe0f5', 21, 2, 6, 5);
        bola('#17121c', 10, 15, 5);
        bola('#17121c', 30, 15, 5);
        bola('#9a9aa6', 10, 15, 2);
        bola('#9a9aa6', 30, 15, 2);
      });
    }
    // Los restaurantes (con su letrero).
    const local = (clave, pared, color, nombre, extra) =>
      dibujar(clave, 128, 96, (r, bola, g) => {
        r('#17121c', 0, 18, 128, 78);
        r(pared, 2, 20, 124, 76);
        r(color, 2, 20, 124, 26);
        for (let x = 2; x < 126; x += 12) r((x / 12) % 2 < 1 ? color : '#ffffff', x, 46, 12, 10);
        r('#2c3a4a', 10, 62, 56, 28);
        r('#6b3a22', 82, 60, 30, 36);
        r('#e8c45a', 86, 78, 4, 4);
        g.fillStyle = '#ffffff';
        g.font = `bold ${nombre.length > 3 ? 18 : 24}px monospace`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(nombre, 64, 34);
        if (extra) extra(r, bola);
      });
    local('t-kfc', '#f4f1ea', '#d32f2f', 'KFC', (r, bola) => {
      bola('#c98a3a', 55, 5, 6); // el balde de pollo en el techo
      bola('#c98a3a', 66, 3, 7);
      bola('#c98a3a', 75, 7, 5);
      r('#f4f1ea', 50, 6, 30, 14);
      r('#d32f2f', 56, 6, 5, 14);
      r('#d32f2f', 69, 6, 5, 14);
    });
    local('t-pizza', '#f2d9a0', '#2e7d4f', 'PIZZA');
    local('t-helados', '#f4d6e4', '#a04a8a', 'HELADOS');
  }

  // El dibujo de espaldas solo tiene una pose: para que caminen se le levanta un pie y luego
  // el otro. Cuadros: 0 quieto, 1 pie izquierdo arriba, 2 pie derecho arriba.
  crearPasos(nombre) {
    const clave = `${nombre}_pasos`;
    if (this.textures.exists(clave)) return;
    const original = this.textures.get(`${nombre}_poses`).getSourceImage();
    const c = this.textures.createCanvas(clave, 96, 32);
    const g = c.getContext();
    for (let f = 0; f < 3; f++) {
      g.drawImage(original, 32, 0, 32, 32, f * 32, 0, 32, 32);
      if (f) {
        const x = f === 1 ? 0 : 16; // media figura: izquierda o derecha
        g.clearRect(f * 32 + x, 23, 16, 9);
        g.drawImage(original, 32 + x, 25, 16, 7, f * 32 + x, 23, 16, 7);
      }
      c.add(f, 0, f * 32, 0, 32, 32);
    }
    c.refresh();
    this.anims.create({ key: `${nombre}-camina-espalda`, frames: [1, 0, 2, 0].map((frame) => ({ key: clave, frame })), frameRate: 7, repeat: -1 });
  }

  cielo() {
    const g = this.add.graphics().setDepth(0);
    [0x5fa8e8, 0x78bbf0, 0x94ccf4, 0xb4ddf8, 0xd4ecfa].forEach((c, i) => g.fillStyle(c).fillRect(0, i * 17, ANCHO, 17));
    // Las montañas de Cali al fondo.
    const puntos = [[0, 80], [0, 66], [50, 52], [95, 68], [150, 56], [210, 70], [270, 48], [330, 66], [370, 58], [400, 68], [400, 80]];
    g.fillStyle(0x6f93b8).fillPoints(puntos.map(([x, y]) => ({ x, y })), true);
  }

  // --- Poner las cosas en el camino ----------------------------------------------------------
  // x = a qué lado (0 es justo debajo del cable), d = a qué distancia, tam = qué tan alto es.
  poner(clave, x, d, tam, extra = {}) {
    const s = this.add.image(0, 0, clave).setOrigin(0.5, 1).setVisible(false);
    this.cosas.push({ s, x, d, tam, ...extra });
    return s;
  }

  sembrar() {
    const azar = new Phaser.Math.RandomDataGenerator(['tirolesa']);
    const lados = [-1, 1];
    // Edificios a los lados durante todo el viaje.
    for (let d = 0; d < 250; d += 6) {
      for (const l of lados) this.poner(azar.pick(['t-casa', 't-torre', 't-ladrillo']), l * azar.realInRange(10, 13), d + azar.realInRange(0, 3), azar.realInRange(3.6, 5.2));
    }
    // Parque 1: árboles, bancas y columpios.
    for (let d = 16; d < 60; d += 1.6) {
      for (const l of lados) this.poner('t-arbol', l * azar.realInRange(1.9, 7.5), d + azar.realInRange(0, 1), azar.realInRange(1.7, 2.7));
    }
    for (const d of [22, 34, 46, 56]) this.poner('t-banca', (d % 4 ? -1 : 1) * 1.6, d, 0.4);
    this.poner('t-columpio', -3.2, 30, 1);
    this.poner('t-columpio', 3.4, 48, 1);
    // Parque 2: palmas y un lago.
    for (let d = 85; d < 136; d += 1.8) {
      for (const l of lados) this.poner(d % 3.6 < 1.8 ? 't-palma' : 't-arbol', l * azar.realInRange(3.6, 8), d + azar.realInRange(0, 1), azar.realInRange(1.9, 2.9));
    }
    for (const d of [90, 124, 132]) this.poner('t-banca', d % 4 ? -1.8 : 1.8, d, 0.4);
    // Los carros que cruzan las dos calles (uno por cada carril, en sentidos contrarios).
    for (const inicio of [62, 138]) {
      for (const [carril, vel, colores] of [[inicio + 6, 5, ['t-carro-rojo', 't-carro-azul', 't-carro-amarillo']], [inicio + 14, -4, ['t-carro-azul', 't-carro-amarillo', 't-carro-rojo']]]) {
        colores.forEach((clave, i) => this.poner(clave, i * 9 - 12, carril, 0.75, { vel }).setFlipX(vel < 0));
      }
    }
    // La plaza de comidas: KFC en la mitad y otros restaurantes al lado.
    this.kfc = this.poner('t-kfc', 0, 216, 3.2);
    this.poner('t-pizza', -4.6, 217, 2.8);
    this.poner('t-helados', 4.6, 217, 2.8);
    // Zombis caminando por los parques y las calles.
    const tipos = ['zombi', ...ZOMBIS_DE_MARIANA];
    for (const v of tipos) {
      if (!this.anims.exists('tirolesa-' + v)) {
        this.anims.create({ key: 'tirolesa-' + v, frames: this.anims.generateFrameNumbers(v, { start: 1, end: 4 }), frameRate: 5, repeat: -1 });
      }
    }
    [[-1, 26, 0.5], [2, 40, -0.4], [-2.5, 55, 0.3], [1, 70, 0.8], [-3, 78, -0.6], [3, 100, -0.3], [-3, 115, 0.4], [0, 146, -0.7], [2, 152, 0.5], [-1.5, 180, 0.3], [2.5, 195, -0.3]].forEach(([x, d, vel], i) => {
      const v = tipos[i % tipos.length];
      const z = this.add.sprite(0, 0, v).setOrigin(0.5, 1).setVisible(false).play('tirolesa-' + v);
      z.setFlipX(vel < 0);
      this.cosas.push({ s: z, x, d, tam: v === 'zombi' || ZOMBIS_PIXEL_EXACTO.includes(v) ? 0.9 : 0.58, vel });
    });
  }

  // La ventana del piso 7 por la que salen: se abre hacia los lados al empezar.
  ventana() {
    const marco = this.add.container(ANCHO / 2, ALTO / 2).setDepth(1700);
    const g = this.add.graphics();
    g.fillStyle(0xecd9c6);
    g.fillRect(-200, -113, 400, 26).fillRect(-200, 87, 400, 26).fillRect(-200, -113, 40, 226).fillRect(160, -113, 40, 226);
    g.lineStyle(6, 0x5a4636).strokeRect(-160, -87, 320, 174);
    marco.add(g);
    this.tweens.add({ targets: marco, scale: 2.2, alpha: 0, delay: 500, duration: 1400, ease: 'Sine.easeIn', onComplete: () => marco.destroy() });
  }

  // --- Cada instante -----------------------------------------------------------------------
  // Dónde cae en la pantalla un punto del piso que está a distancia z y a un lado x.
  punto(x, z) {
    return { x: ANCHO / 2 + (x * LENTE) / z, y: HORIZONTE + (this.viaje.alto * LENTE) / z };
  }

  pintarSuelo(tiempo) {
    const g = this.suelo;
    const { d } = this.viaje;
    g.clear();
    // Franja de pantalla entre dos distancias del camino.
    const franja = (color, desde, hasta) => {
      const cerca = Math.max(desde - d, 1.5);
      const lejos = Math.min(hasta - d, 400);
      if (lejos <= cerca) return;
      const y0 = this.punto(0, lejos).y;
      const y1 = Math.min(ALTO, this.punto(0, cerca).y);
      if (y1 > y0) g.fillStyle(color).fillRect(0, y0, ANCHO, y1 - y0 + 0.5);
    };
    // Un pedazo del piso entre dos lados (para caminos y rayas).
    const pedazo = (color, x0, x1, desde, hasta) => {
      const cerca = Math.max(desde - d, 1.5);
      const lejos = hasta - d;
      if (lejos <= cerca) return;
      g.fillStyle(color).fillPoints([this.punto(x0, cerca), this.punto(x1, cerca), this.punto(x1, lejos), this.punto(x0, lejos)], true);
    };
    g.fillStyle(0x6c9a5a).fillRect(0, HORIZONTE, ANCHO, ALTO - HORIZONTE);
    for (const [desde, hasta, tipo] of TRAMOS) {
      if (tipo === 'calle') {
        franja(0xb8b4aa, desde, hasta); // andenes
        franja(0x3b3943, desde + 2, hasta - 2);
        franja(0xe8e8ee, desde + 2.6, desde + 3);
        franja(0xe8e8ee, hasta - 3, hasta - 2.6);
        // La raya amarilla que separa los dos carriles.
        const medio = (desde + hasta) / 2;
        for (let x = -24; x < 24; x += 2.4) pedazo(0xf2d04a, x, x + 1.4, medio - 0.35, medio + 0.35);
        continue;
      }
      // Pasto o cemento, a rayas para que se note que avanzan.
      const colores = tipo === 'parque2' ? [0x4f8a52, 0x589659] : tipo === 'parque1' ? [0x6fa856, 0x78b35e] : tipo === 'plaza' ? [0xc4b59a, 0xcfc1a6] : [0x9a968e, 0xa4a098];
      for (let a = desde; a < hasta; a += 4) franja(colores[Math.floor((a - desde) / 4) % 2], a, Math.min(a + 4, hasta));
      if (tipo === 'parque1') pedazo(0xd8c49a, -0.8, 0.8, desde, hasta);
      if (tipo === 'parque2') {
        pedazo(0xd8c49a, -3.4, -2.6, desde, hasta);
        pedazo(0xd8c49a, 2.6, 3.4, desde, hasta);
        pedazo(0xe8d8a8, -2.4, 2.4, 96, 122); // la orilla
        pedazo(0x3f86c4, -2, 2, 98, 120); // el lago
        for (let a = 100; a < 118; a += 4) pedazo(0x8fc4ee, -1 + Math.sin(tiempo / 300 + a) * 0.6, 0.2 + Math.sin(tiempo / 300 + a) * 0.6, a, a + 0.5);
      }
    }
  }

  moverCosas(dt) {
    const { d } = this.viaje;
    for (const c of this.cosas) {
      if (c.vel) {
        c.x += c.vel * dt;
        if (c.x > 14) c.x -= 28;
        if (c.x < -14) c.x += 28;
      }
      const z = c.d - d;
      if (z < 2.2 || z > 90) {
        c.s.setVisible(false);
        continue;
      }
      const p = this.punto(c.x, z);
      c.s.setVisible(true).setPosition(p.x, p.y).setScale((c.tam * LENTE) / z / c.s.height).setDepth(1000 - z);
    }
  }

  // Los cables, el arnés y las rayitas de viento.
  pintarTirolesa(tiempo) {
    const g = this.cables;
    g.clear();
    const lejos = this.kfc.visible ? { x: ANCHO / 2, y: this.kfc.y - this.kfc.displayHeight } : { x: ANCHO / 2, y: HORIZONTE + 6 };
    for (const v of this.viajeros) {
      if (this.llegando) {
        v.arnes.clear();
        g.lineStyle(1.5, 0x17121c).lineBetween(v.x, 0, lejos.x + (v.x < 200 ? -6 : 6), lejos.y);
        continue;
      }
      const vaiven = Math.sin(tiempo / 380 + v.fase) * 4;
      const polea = { x: v.x + vaiven * 0.4, y: 96 };
      const fin = { x: lejos.x + (v.x < 200 ? -6 : 6), y: lejos.y };
      // El cable viene de atrás (por encima de la pantalla), pasa por la polea y sigue hasta KFC.
      const atras = { x: polea.x + (polea.x - fin.x) * 2, y: polea.y + (polea.y - fin.y) * 2 };
      g.lineStyle(2, 0x17121c).lineBetween(atras.x, atras.y, polea.x, polea.y);
      g.lineStyle(1.2, 0x17121c).lineBetween(polea.x, polea.y, fin.x, fin.y);
      v.s.setPosition(v.x + vaiven, 214 + Math.sin(tiempo / 250 + v.fase) * 2).setAngle(-vaiven);
      const a = v.arnes;
      a.clear();
      a.fillStyle(0x17121c).fillCircle(polea.x, polea.y, 4).fillRect(polea.x - 12, polea.y + 8, 24, 4);
      a.lineStyle(2, 0x17121c).lineBetween(polea.x, polea.y, polea.x - 10, polea.y + 9).lineBetween(polea.x, polea.y, polea.x + 10, polea.y + 9);
      a.lineStyle(2, 0xc0392b).lineBetween(polea.x - 11, polea.y + 11, v.s.x - 18, 170).lineBetween(polea.x + 11, polea.y + 11, v.s.x + 18, 170);
    }
    const w = this.viento;
    w.clear();
    if (this.llegando) return;
    for (let i = 0; i < 14; i++) {
      const k = (tiempo / 700 + i * 0.37) % 1;
      const ang = i * 2.4;
      const r = 90 + k * 160;
      const x = ANCHO / 2 + Math.cos(ang) * r;
      const y = HORIZONTE + Math.sin(ang) * r * 0.6;
      w.lineStyle(1, 0xffffff, 0.5 * (1 - k)).lineBetween(x, y, x + Math.cos(ang) * 14 * k, y + Math.sin(ang) * 9 * k);
    }
  }

  // Se sueltan de la tirolesa, caminan hasta el local y entran por la puerta.
  aterrizar() {
    this.llegando = true;
    sonar('paso');
    const k = this.kfc;
    const izq = k.x - k.displayWidth / 2;
    const arriba = k.y - k.displayHeight;
    const puerta = {
      x: izq + (97 / 128) * k.displayWidth,
      ancho: (30 / 128) * k.displayWidth,
      alto: (36 / 96) * k.displayHeight,
      y: k.y,
    };
    // El andén que lleva a la puerta.
    const anden = this.add.graphics().setDepth(1400);
    anden.fillStyle(0xe2d8c4).fillPoints(
      [
        { x: puerta.x - puerta.ancho / 2 - 3, y: puerta.y },
        { x: puerta.x + puerta.ancho / 2 + 3, y: puerta.y },
        { x: ANCHO / 2 + 75, y: ALTO },
        { x: ANCHO / 2 - 75, y: ALTO },
      ],
      true
    );
    // La puerta abierta (con la luz de adentro); aparece cuando están llegando.
    const abierta = this.add.graphics().setDepth(1401).setVisible(false);
    abierta.fillStyle(0x2a1408).fillRect(puerta.x - puerta.ancho / 2, puerta.y - puerta.alto, puerta.ancho, puerta.alto);
    abierta.fillStyle(0xffcf6a, 0.55).fillRect(puerta.x - puerta.ancho / 2 + 4, puerta.y - puerta.alto + 4, puerta.ancho - 8, puerta.alto - 4);

    const escala = puerta.alto / 31; // al llegar caben justo por la puerta
    this.viajeros.forEach((v, i) => {
      v.s.setAngle(0).setDepth(1600 - i);
      this.time.delayedCall(300 + i * 1100, () => {
        v.s.play(`${v.nombre}-camina-espalda`);
        this.tweens.add({
          targets: v.s,
          x: puerta.x,
          y: puerta.y + 3,
          scale: escala,
          duration: 2400,
          onUpdate: () => this.sonarPaso(),
          onComplete: () => {
            // Cruza el marco: se mete un poquito más y desaparece adentro.
            this.tweens.add({ targets: v.s, y: puerta.y - 5, scale: escala * 0.8, alpha: 0, duration: 600, onComplete: () => v.s.stop() });
          },
        });
      });
    });
    this.time.delayedCall(2200, () => {
      abierta.setVisible(true);
      sonar('puerta');
    });
    this.time.delayedCall(5000, () => {
      abierta.setVisible(false);
      sonar('puerta');
    });
    this.time.delayedCall(5900, () => this.ganar());
  }

  sonarPaso() {
    if (this.time.now < (this.proximoPaso || 0)) return;
    this.proximoPaso = this.time.now + 280;
    sonar('paso');
  }

  ganar() {
    sonar('victoria');
    this.add.rectangle(0, 0, ANCHO, ALTO, 0x000000, 0.7).setOrigin(0).setDepth(1800);
    this.letras(ANCHO / 2, ALTO / 2, '¡Nivel 5 superado!\nLlegaron a KFC', 12, '#ffd54a').setDepth(1801);
    this.time.delayedCall(3500, () => this.scene.start('KFC')); // adentro del local
  }

  update(tiempo, delta) {
    this.pintarSuelo(tiempo);
    this.moverCosas(Math.min(delta, 50) / 1000);
    this.pintarTirolesa(tiempo);
  }
}
