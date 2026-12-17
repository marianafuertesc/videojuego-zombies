import Phaser from 'phaser';

// Tamaño del juego: 480x270 = 30x17 bloques de 16 px.
// Es pequeño a propósito: así los sprites de 16x16 se ven grandes al ampliar
// la pantalla, como en un juego de pixel art de verdad.
const ANCHO = 480;
const ALTO = 270;
const BLOQUE = 16;

class EscenaPrueba extends Phaser.Scene {
  constructor() {
    super('EscenaPrueba');
  }

  create() {
    // --- 1. Gráficos temporales -------------------------------------------
    // Dibujamos rectángulos de colores y los guardamos como "texturas".
    // Cuando tengas tus sprites de Piskel, solo cambiamos esto por tus PNG.
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x5c5c7a).fillRect(0, 0, BLOQUE, BLOQUE);
    g.lineStyle(1, 0x3a3a52).strokeRect(0, 0, BLOQUE, BLOQUE);
    g.generateTexture('bloque', BLOQUE, BLOQUE); // bloque 16x16

    g.clear();
    g.fillStyle(0x7cfc00).fillRect(0, 0, 16, 32);
    g.fillStyle(0x000000).fillRect(10, 6, 3, 3); // un "ojo" para ver hacia dónde mira
    g.generateTexture('jugador', 16, 32); // personaje 16x32
    g.destroy();

    // --- 2. Plataformas (objetos que no se mueven) -------------------------
    this.plataformas = this.physics.add.staticGroup();

    // Suelo: una fila de bloques en la parte de abajo.
    for (let x = BLOQUE / 2; x < ANCHO; x += BLOQUE) {
      this.plataformas.create(x, ALTO - BLOQUE / 2, 'bloque');
    }
    // Algunas plataformas flotantes para practicar saltos.
    this.crearPlataforma(120, ALTO - 80, 4);
    this.crearPlataforma(260, ALTO - 120, 5);
    this.crearPlataforma(380, ALTO - 70, 3);

    // --- 3. El jugador -----------------------------------------------------
    this.jugador = this.physics.add.sprite(40, 100, 'jugador');
    this.jugador.setCollideWorldBounds(true); // no se sale de la pantalla

    // Le decimos a la física: el jugador choca con las plataformas.
    this.physics.add.collider(this.jugador, this.plataformas);

    // --- 4. Teclado ---------------------------------------------------------
    this.flechas = this.input.keyboard.createCursorKeys();
    this.teclas = this.input.keyboard.addKeys('W,A,D,SPACE');

    this.add.text(8, 6, 'Flechas o A/D para moverte, ↑/W/Espacio para saltar', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#ffffff',
    });
  }

  // Crea una fila de 'cantidad' bloques empezando en (x, y).
  crearPlataforma(x, y, cantidad) {
    for (let i = 0; i < cantidad; i++) {
      this.plataformas.create(x + i * BLOQUE, y, 'bloque');
    }
  }

  // update() se ejecuta ~60 veces por segundo. Aquí leemos el teclado.
  update() {
    const izquierda = this.flechas.left.isDown || this.teclas.A.isDown;
    const derecha = this.flechas.right.isDown || this.teclas.D.isDown;
    const saltar =
      this.flechas.up.isDown || this.teclas.W.isDown || this.teclas.SPACE.isDown;

    if (izquierda) {
      this.jugador.setVelocityX(-120);
      this.jugador.setFlipX(true);
    } else if (derecha) {
      this.jugador.setVelocityX(120);
      this.jugador.setFlipX(false);
    } else {
      this.jugador.setVelocityX(0);
    }

    // Solo puede saltar si está tocando el suelo (no en el aire).
    if (saltar && this.jugador.body.blocked.down) {
      this.jugador.setVelocityY(-340);
    }
  }
}

const config = {
  type: Phaser.AUTO,
  width: ANCHO,
  height: ALTO,
  parent: 'juego',
  backgroundColor: '#1a1a2e',
  pixelArt: true,
  // Ajusta el juego a la ventana manteniendo la proporción.
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  // Física "arcade": simple y rápida, ideal para plataformas.
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: 900 }, debug: false },
  },
  scene: [EscenaPrueba],
};

new Phaser.Game(config);
