import Phaser from 'phaser';

// Una "escena" es una pantalla del juego (menú, nivel 1, etc.).
// Por ahora tenemos una sola, vacía, con un texto.
class EscenaPrueba extends Phaser.Scene {
  constructor() {
    super('EscenaPrueba');
  }

  // create() se ejecuta una vez, cuando la escena empieza.
  create() {
    this.add
      .text(480, 270, '¡Hola, universidad zombie!', {
        fontFamily: 'monospace',
        fontSize: '32px',
        color: '#7CFC00',
      })
      .setOrigin(0.5); // centra el texto en esa posición
  }
}

// Configuración general del juego.
const config = {
  type: Phaser.AUTO,        // usa WebGL si se puede, si no Canvas
  width: 960,               // ancho del juego (60 bloques de 16 px)
  height: 540,              // alto del juego
  parent: 'juego',          // id del div del index.html
  backgroundColor: '#1a1a2e',
  pixelArt: true,           // evita que el pixel art se vea borroso
  scene: [EscenaPrueba],
};

new Phaser.Game(config);
