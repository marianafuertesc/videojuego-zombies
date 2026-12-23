import Phaser from 'phaser';

// NIVEL 2: rumbo al F. Es un solo piso, muy largo, de izquierda a derecha.
// Por ahora los fondos son un BOCETO dibujado con rectángulos; después se cambian por tu arte.
//
// El Nivel 2 "hereda" del Nivel 1 (la clase Base, como en Java con `extends`): los jugadores,
// los zombis, el combate y las vidas son los mismos. Aquí solo cambia el mapa.

const ALTO = 225;
const SUELO = 190; // altura donde pisan los pies
const IMG = 4;     // crearZombie pide medidas "de imagen" (mundo x 4)

// Las zonas, en orden. `ancho` en píxeles del mundo (una pantalla son 400).
const ZONAS = [
  { id: 'salida', nombre: 'Salida del edificio', ancho: 400 },
  // `foto`: zonas que ya tienen tu arte (public/assets/niveles2). `filaPiso` es la fila de la
  // imagen original donde se paran los pies, y `ancho` = 1672 px de la imagen x 0.32.
  { id: 'wonka', nombre: 'Wonka', ancho: 535, foto: true, filaPiso: 766 },
  { id: 'camino', nombre: 'Camino entre edificios', ancho: 700 },
  { id: 'edificioL', nombre: 'Edificio L · Medicina', ancho: 700 },
  { id: 'calle', nombre: 'La calle', ancho: 400 },
  { id: 'tenis', nombre: 'Canchas de tenis', ancho: 900 },
  { id: 'coliseo', nombre: 'Coliseo', ancho: 900 },
  { id: 'puente', nombre: 'El puentecito', ancho: 400 },
  { id: 'banos', nombre: 'Los baños', ancho: 500 },
  { id: 'carro', nombre: 'El carro', ancho: 500 },
];
let suma = 0;
for (const z of ZONAS) {
  z.x = suma;
  suma += z.ancho;
}
const MUNDO_ANCHO = suma;
const CARRO_X = MUNDO_ANCHO - 200;

// --- Dibujos ----------------------------------------------------------------------------
const caja = (g, color, x, y, w, h) => g.fillStyle(color, 1).fillRect(x, y, w, h);

function cielo(g, w) {
  caja(g, 0x9fd4ee, 0, 0, w, 60);
  caja(g, 0xc4e6f3, 0, 60, w, SUELO - 60);
}

function ladrillos(g, x, y, w, h, color = 0xb4573a) {
  caja(g, color, x, y, w, h);
  g.fillStyle(0x8f4330, 1);
  for (let f = 0; f * 6 < h; f++) {
    g.fillRect(x, y + f * 6, w, 1);
    for (let c = (f % 2) * 6; c < w; c += 12) g.fillRect(x + c, y + f * 6, 1, Math.min(6, h - f * 6));
  }
}

function edificio(g, x, y, w, color) {
  ladrillos(g, x, y, w, SUELO - y, color);
  for (let fy = y + 12; fy < SUELO - 30; fy += 40) {
    for (let fx = x + 12; fx < x + w - 24; fx += 40) {
      caja(g, 0x2b3440, fx, fy, 22, 24);
      caja(g, 0x6f8799, fx + 2, fy + 2, 8, 20);
      caja(g, 0x6f8799, fx + 12, fy + 2, 8, 20);
    }
  }
}

function piso(g, w, color, linea) {
  caja(g, color, 0, SUELO, w, ALTO - SUELO);
  g.fillStyle(linea, 1);
  g.fillRect(0, SUELO, w, 2);
  for (let x = 0; x < w; x += 24) g.fillRect(x, SUELO, 1, ALTO - SUELO);
  g.fillRect(0, SUELO + 16, w, 1);
}

function palma(g, x, alto) {
  for (let y = SUELO - alto; y < SUELO; y += 6) caja(g, y % 12 ? 0x8a8264 : 0x776f54, x, y, 7, 6);
  const tope = SUELO - alto;
  g.lineStyle(5, 0x2f8a3a, 1);
  for (const [dx, dy] of [[-34, 14], [-26, -10], [-6, -24], [20, -16], [36, 10]]) {
    g.lineBetween(x + 3, tope, x + 3 + dx, tope + dy);
  }
}

function arbusto(g, x, w) {
  for (let i = 0; i < w; i += 14) {
    g.fillStyle(0x2f7d32, 1).fillCircle(x + i + 7, SUELO - 8, 11);
    g.fillStyle(0x55a845, 1).fillCircle(x + i + 4, SUELO - 12, 5);
  }
}

function sombrilla(g, x, color) {
  caja(g, 0x8a5a2b, x - 1, 108, 3, SUELO - 108);
  g.fillStyle(color, 1).fillTriangle(x - 46, 116, x + 46, 116, x, 92);
  caja(g, color, x - 46, 116, 92, 4);
  // mesa y dos sillas
  caja(g, 0xc9ced3, x - 20, 164, 40, 3);
  for (const s of [-34, 26]) {
    caja(g, 0x9aa3ab, x + s, 150, 3, SUELO - 150);
    caja(g, 0xc9ced3, x + s - 2, 170, 12, 3);
    caja(g, 0x9aa3ab, x + s + 7, 170, 3, SUELO - 170);
  }
}

function reja(g, x, w, y) {
  g.fillStyle(0x6d747c, 0.8);
  for (let i = 0; i <= w; i += 10) g.fillRect(x + i, y, 1, SUELO - y);
  for (let j = y; j < SUELO; j += 12) g.fillRect(x, j, w, 1);
  g.fillStyle(0x454b52, 1);
  for (let i = 0; i <= w; i += 80) g.fillRect(x + i, y - 4, 4, SUELO - y + 4);
  g.fillRect(x, y - 4, w + 4, 3);
}

const DIBUJOS = {
  salida(g, w) {
    edificio(g, 0, 20, 220);
    caja(g, 0x3a2a24, 130, 118, 60, SUELO - 118); // puerta por la que salen
    arbusto(g, 240, 150);
    palma(g, 320, 130);
    piso(g, w, 0xbdb6aa, 0x8d867a);
  },
  camino(g, w) {
    edificio(g, 0, 10, 240, 0xa94f36);
    edificio(g, 460, 30, 240, 0xc06a48);
    palma(g, 300, 140);
    palma(g, 390, 110);
    arbusto(g, 240, 220);
    piso(g, w, 0xaaa9a4, 0x7f7e79); // cemento
  },
  edificioL(g, w) {
    ladrillos(g, 40, 6, 620, SUELO - 6, 0xc4603a);
    // corredores abiertos con barandas
    for (const y of [34, 90]) {
      for (let x = 60; x < 630; x += 120) {
        caja(g, 0x3a2620, x, y, 96, 36);
        caja(g, 0x1d1d22, x, y + 24, 96, 2);
        for (let i = 0; i < 96; i += 8) caja(g, 0x1d1d22, x + i, y + 24, 1, 12);
      }
      caja(g, 0xb9b2a6, 40, y + 36, 620, 6);
    }
    caja(g, 0x7fa383, 300, 6, 34, SUELO - 6); // columna verde
    for (let x = 80; x < 640; x += 90) caja(g, 0x34404c, x, 146, 40, 44);
    piso(g, w, 0xbdb6aa, 0x8d867a);
  },
  calle(g, w) {
    for (let x = 20; x < w; x += 70) {
      g.fillStyle(0x3c8a44, 1).fillCircle(x, 130, 34);
      caja(g, 0x6b4a2f, x - 3, 140, 6, 50);
    }
    piso(g, w, 0x44464b, 0x44464b); // asfalto
    for (let x = 90; x < 310; x += 36) caja(g, 0xf2f2f2, x, SUELO + 4, 18, ALTO - SUELO - 8); // cebra
    caja(g, 0xd9d3c5, 0, SUELO, 60, ALTO - SUELO); // andenes
    caja(g, 0xd9d3c5, w - 60, SUELO, 60, ALTO - SUELO);
    caja(g, 0x333333, 40, 110, 4, 80);
    caja(g, 0xf4c430, 30, 90, 24, 24); // señal de cruce
  },
  tenis(g, w) {
    for (let x = 0; x < w; x += 90) g.fillStyle(0x3c8a44, 1).fillCircle(x + 40, 120, 30);
    for (const x0 of [30, 470]) { // dos canchas
      caja(g, 0xd9762f, x0, 150, 400, SUELO - 150);
      caja(g, 0xffffff, x0 + 20, 162, 360, 2);
      caja(g, 0xffffff, x0 + 20, 182, 360, 2);
      caja(g, 0x222222, x0 + 198, 156, 4, 34); // la malla del centro
      caja(g, 0xeeeeee, x0 + 188, 156, 24, 3);
      reja(g, x0, 400, 74);
    }
    piso(g, w, 0xd9762f, 0xb85f22); // arena naranja
  },
  coliseo(g, w) {
    caja(g, 0xd8d2c4, 30, 40, 840, SUELO - 40);
    caja(g, 0x5b6670, 10, 22, 880, 20); // techo
    g.fillStyle(0x76828d, 1).fillTriangle(10, 22, 890, 22, 450, 2);
    for (const x of [200, 640]) { // tableros de basket
      caja(g, 0x555555, x + 18, 100, 3, 90);
      caja(g, 0xffffff, x, 84, 40, 26);
      caja(g, 0xe8641e, x + 8, 108, 24, 3);
    }
    caja(g, 0x222222, 450, 130, 2, 60); // malla de voley
    caja(g, 0xffffff, 410, 130, 82, 12);
    for (let x = 40; x <= 840; x += 160) caja(g, 0xc0302b, x, 40, 16, SUELO - 40); // columnas rojas
    reja(g, 30, 840, 120);
    piso(g, w, 0xc99a62, 0xa87b48);
  },
  puente(g, w) {
    arbusto(g, 0, w);
    for (let x = 20; x < w; x += 80) g.fillStyle(0x3c8a44, 1).fillCircle(x, 135, 30);
    piso(g, w, 0x9a6b3f, 0x6f4a2a); // tablas
    caja(g, 0x3f8fc4, 60, SUELO + 12, 280, ALTO - SUELO - 12); // agua por debajo
    for (let x = 70; x < 330; x += 40) caja(g, 0xa9d8ee, x, SUELO + 22, 18, 2);
    g.fillStyle(0x7a4f2c, 1);
    for (let x = 50; x <= 350; x += 30) g.fillRect(x, 158, 4, SUELO - 158);
    g.fillRect(50, 156, 304, 4);
  },
  banos(g, w) {
    palma(g, 40, 130);
    palma(g, 450, 120);
    ladrillos(g, 110, 80, 280, SUELO - 80, 0xb4573a);
    caja(g, 0x7a3b2a, 100, 68, 300, 14); // techo
    for (const x of [150, 300]) {
      caja(g, 0x55606a, x, 130, 40, SUELO - 130);
      caja(g, 0xdddddd, x + 30, 160, 4, 4);
    }
    piso(g, w, 0xbdb6aa, 0x8d867a);
  },
  carro(g, w) {
    arbusto(g, 0, w);
    for (let x = 30; x < w; x += 100) g.fillStyle(0x3c8a44, 1).fillCircle(x, 120, 36);
    piso(g, w, 0x55575c, 0x3f4146); // parqueadero
    for (let x = 60; x < w; x += 120) caja(g, 0xf2f2f2, x, SUELO + 2, 3, 26);
  },
};

// La camioneta blanca, dibujada aparte (mira a la izquierda).
function camioneta(g) {
  g.fillStyle(0xf4f6f8, 1);
  g.fillRoundedRect(0, 34, 170, 36, 8);
  g.fillPoints([{ x: 34, y: 36 }, { x: 58, y: 6 }, { x: 156, y: 6 }, { x: 166, y: 36 }], true);
  g.fillStyle(0x2b3a4a, 1);
  g.fillPoints([{ x: 46, y: 34 }, { x: 63, y: 11 }, { x: 94, y: 11 }, { x: 94, y: 34 }], true);
  g.fillRect(99, 11, 30, 23);
  g.fillRect(134, 11, 20, 23);
  caja(g, 0xc7ccd1, 0, 60, 170, 6);
  caja(g, 0xffe9a0, 1, 42, 9, 7); // farola
  caja(g, 0xd03030, 163, 42, 6, 10); // stop
  for (const x of [34, 134]) {
    g.fillStyle(0x1c1c20, 1).fillCircle(x, 68, 17);
    g.fillStyle(0xb8bec4, 1).fillCircle(x, 68, 8);
  }
}

export default function crearNivel2(Base) {
  return class Nivel2 extends Base {
    constructor() {
      super('Nivel2');
    }

    preload() {
      super.preload();
      for (const z of ZONAS) {
        if (z.foto) this.load.image('foto-' + z.id, `assets/niveles2/${z.id}.webp`);
      }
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
      this.mundoAncho = MUNDO_ANCHO;
      this.mundoAlto = ALTO;
      this.zonaActual = null;
      this.avisoZona = null;

      this.crearTexturas();
      this.prepararTextos();
      this.crearAnimaciones();
      this.dibujarZonas();

      this.physics.world.setBounds(0, 0, MUNDO_ANCHO, ALTO);
      this.cameras.main.setOrigin(0, 0).setZoom(3);

      this.plataformas = this.physics.add.staticGroup();
      this.escaleras = this.physics.add.staticGroup();
      this.rampas = [];
      this.plataformas
        .create(MUNDO_ANCHO / 2, SUELO + 6, 'bloque')
        .setDisplaySize(MUNDO_ANCHO, 12)
        .setVisible(false)
        .refreshBody();

      this.zombies = this.physics.add.group();
      this.tarjetas = this.physics.add.group();
      this.physics.add.collider(this.zombies, this.plataformas);
      this.crearZombisDelCamino();

      this.pistaLector = this.add.text(0, 0, '').setVisible(false); // (solo lo usa el Nivel 1)
      this.crearJugadores();
      this.jugadores.forEach((j, i) => {
        j.sprite.setPosition(150 + i * 40, SUELO - 42);
        j.arma = 'espada'; // las que les dio Soto
      });
      this.puntoCamara.setPosition(200, SUELO - 10);
      this.seguirCamara(1);
      this.crearMarcadores();
      this.setObjetivo('Crucen la universidad hasta el carro, en el F →');
      const KC = Phaser.Input.Keyboard.KeyCodes;
      this.teclasAvanzar = [this.input.keyboard.addKey(KC.ENTER), this.input.keyboard.addKey(KC.SPACE)];
    }

    dibujarZonas() {
      for (const z of ZONAS) {
        const clave = 'zona-' + z.id;
        if (!z.foto && !this.textures.exists(clave)) {
          const g = this.make.graphics({ x: 0, y: 0, add: false });
          cielo(g, z.ancho);
          DIBUJOS[z.id](g, z.ancho);
          g.generateTexture(clave, z.ancho, ALTO);
          g.destroy();
        }
      }
      // De derecha a izquierda, para que cada zona tape lo que se salga de la siguiente.
      ZONAS.forEach((z, i) => {
        const profundidad = -10 - i * 0.01;
        if (!z.foto) {
          this.add.image(z.x, 0, 'zona-' + z.id).setOrigin(0).setDepth(profundidad);
          return;
        }
        // Tu imagen mide 3 px por píxel del mundo; se sube o baja para que el andén quede en SUELO.
        this.textures.get('foto-' + z.id).setFilter(Phaser.Textures.FilterMode.LINEAR);
        this.add.image(z.x, SUELO - z.filaPiso * 0.32, 'foto-' + z.id).setOrigin(0).setScale(1 / 3).setDepth(profundidad);
      });

      const letrero = (zona, x, y, texto, color, fondo) =>
        this.add
          .text(ZONAS.find((z) => z.id === zona).x + x, y, texto, {
            fontFamily: 'monospace',
            fontSize: '11px',
            fontStyle: 'bold',
            color,
            backgroundColor: fondo,
            padding: { x: 3, y: 1 },
          })
          .setOrigin(0.5)
          .setDepth(-8);
      letrero('edificioL', 450, 80, 'L · Medicina', '#ffffff', '#1b3a7a');
      letrero('coliseo', 450, 56, 'COLISEO', '#ffffff', '#c0302b');
      letrero('banos', 250, 112, 'BAÑOS', '#ffffff', '#33424f');

      if (!this.textures.exists('camioneta')) {
        const g = this.make.graphics({ x: 0, y: 0, add: false });
        camioneta(g);
        g.generateTexture('camioneta', 172, 86);
        g.destroy();
      }
      this.add.image(CARRO_X, SUELO + 2, 'camioneta').setOrigin(0.5, 1).setDepth(-7);
    }

    crearZombisDelCamino() {
      const variantes = ['zombi', 'zombi_chica', 'zombi_balde'];
      // Posiciones (en el mundo) de los zombis que ya están esperando.
      [700, 1050, 1500, 1800, 2350, 2750, 3050, 3450, 3650, 4050, 4400, 4800, 5250, 5600].forEach((x, i) =>
        this.crearZombie(SUELO * IMG, (x - 100) * IMG, (x + 100) * IMG, variantes[i % 3])
      );
      // Oleadas: al pasar por `x` salen más, por delante de los jugadores.
      this.oleadas = [1200, 2600, 3300, 4300, 5400].map((x) => ({
        piso: SUELO * IMG,
        x: x * IMG,
        zombis: [
          [(x + 250) * IMG, 'zombi'],
          [(x + 300) * IMG, 'zombi_balde'],
        ],
      }));
    }

    // En este nivel el piso es uno solo.
    limitesDePiso(e) {
      e.pisoMin = 8;
      e.pisoMax = MUNDO_ANCHO - 8;
    }

    // Modo ?prueba: las teclas 1 a 6 saltan a distintas partes del camino y 7 va al carro.
    atenderTeclasPrueba() {
      const t = this.teclasPrueba;
      const zona = (id) => ZONAS.find((z) => z.id === id).x + 100;
      const sitios = {
        ONE: zona('wonka'),
        TWO: zona('camino'),
        THREE: zona('edificioL'),
        FOUR: zona('tenis'),
        FIVE: zona('coliseo'),
        SIX: zona('puente'),
        SEVEN: CARRO_X - 250,
      };
      for (const [tecla, x] of Object.entries(sitios)) {
        if (!Phaser.Input.Keyboard.JustDown(t[tecla])) continue;
        for (const j of this.jugadores) j.sprite.setPosition(x, SUELO - 42).setVelocity(0, 0);
        this.seguirCamara(1);
      }
      if (Phaser.Input.Keyboard.JustDown(t.V)) {
        this.inmortal = !this.inmortal;
        this.mostrarMensaje(this.inmortal ? 'Inmortal: SÍ' : 'Inmortal: NO', '#ffcc66');
      }
    }

    update() {
      super.update();
      if (this.enDialogo || this.muerto) return;
      if (this.terminando) return;

      // Avisa el nombre del lugar al entrar en él.
      const x = this.puntoCamara.x;
      const zona = ZONAS.find((z) => x >= z.x && x < z.x + z.ancho);
      if (zona && zona !== this.zonaActual) {
        this.zonaActual = zona;
        if (this.avisoZona) this.avisoZona.destroy(); // que no se monten dos nombres
        this.avisoZona = this.mostrarMensaje(zona.nombre, '#ffffff');
      }

      // Llegada: los DOS junto a la camioneta.
      if (this.jugadores.every((j) => Math.abs(j.sprite.x - CARRO_X) < 110)) {
        this.terminando = true;
        for (const j of this.jugadores) {
          this.terminarGolpe(j);
          j.sprite.setVelocityX(0);
          j.sprite.anims.stop();
        }
        for (const z of this.zombies.getChildren()) z.body.enable = false;
        this.textoObjetivo.setVisible(false);
        this.mostrarMensaje('¡Llegaron al carro!\nLa maleta con armas los espera.', '#66ff88');
      }
    }

    // La tarea de actualizarFinal es el beso del Nivel 1: aquí todavía no hay final animado.
    actualizarFinal() {}
  };
}
