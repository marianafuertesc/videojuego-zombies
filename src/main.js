import Phaser from 'phaser';

// Tamaño del juego: 480x270 = 30x17 bloques de 16 px.
const ANCHO = 480;
const ALTO = 270;
const BLOQUE = 16;

class EscenaPrueba extends Phaser.Scene {
  constructor() {
    super('EscenaPrueba');
  }

  create() {
    // --- Estado del juego (se reinicia cada vez que empieza la escena) ----
    this.vidas = 3;
    this.zombiesEliminados = 0;
    this.invulnerable = false; // true = acaba de recibir daño, no puede recibir más
    this.golpeado = false;     // true = está volando por el golpe, sin control
    this.muerto = false;

    // --- 1. Gráficos temporales -------------------------------------------
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x5c5c7a).fillRect(0, 0, BLOQUE, BLOQUE);
    g.lineStyle(1, 0x3a3a52).strokeRect(0, 0, BLOQUE, BLOQUE);
    g.generateTexture('bloque', BLOQUE, BLOQUE);

    g.clear();
    g.fillStyle(0x7cfc00).fillRect(0, 0, 16, 32);
    g.fillStyle(0x000000).fillRect(10, 6, 3, 3);
    g.generateTexture('jugador', 16, 32);

    g.clear();
    g.fillStyle(0x8a6f9e).fillRect(0, 0, 16, 32); // zombie morado
    g.fillStyle(0xff2222).fillRect(10, 6, 3, 3);  // ojo rojo
    g.generateTexture('zombie', 16, 32);
    g.destroy();

    // --- 2. Plataformas -----------------------------------------------------
    this.plataformas = this.physics.add.staticGroup();
    for (let x = BLOQUE / 2; x < ANCHO; x += BLOQUE) {
      this.plataformas.create(x, ALTO - BLOQUE / 2, 'bloque');
    }
    this.crearPlataforma(120, ALTO - 80, 4);
    this.crearPlataforma(260, ALTO - 120, 5);
    this.crearPlataforma(380, ALTO - 70, 3);

    // --- 3. El jugador ------------------------------------------------------
    this.jugador = this.physics.add.sprite(40, 200, 'jugador');
    this.jugador.setCollideWorldBounds(true);
    this.physics.add.collider(this.jugador, this.plataformas);

    // --- 4. Zombies -----------------------------------------------------------
    // Un "grupo" es una lista de objetos del mismo tipo.
    this.zombies = this.physics.add.group();
    // (x, y, límite izquierdo, límite derecho): cada zombie patrulla entre dos puntos.
    this.crearZombie(300, 200, 220, 440);
    this.crearZombie(268, 100, 256, 330);
    this.crearZombie(150, 200, 100, 200);

    this.physics.add.collider(this.zombies, this.plataformas);
    // overlap = "avísame cuando se toquen" (sin empujarse, a diferencia de collider)
    this.physics.add.overlap(this.jugador, this.zombies, this.tocarZombie, null, this);

    // --- 5. Teclado -----------------------------------------------------------
    this.flechas = this.input.keyboard.createCursorKeys();
    this.teclas = this.input.keyboard.addKeys('W,A,D,SPACE');

    // --- 6. Marcadores en pantalla (HUD) ----------------------------------------
    const estilo = { fontFamily: 'monospace', fontSize: '10px', color: '#ffffff' };
    this.textoVidas = this.add.text(8, 6, '', estilo);
    this.textoZombies = this.add.text(8, 20, '', estilo);
    this.actualizarMarcadores();
  }

  crearPlataforma(x, y, cantidad) {
    for (let i = 0; i < cantidad; i++) {
      this.plataformas.create(x + i * BLOQUE, y, 'bloque');
    }
  }

  crearZombie(x, y, minX, maxX) {
    const z = this.zombies.create(x, y, 'zombie');
    z.minX = minX;
    z.maxX = maxX;
    z.dir = -1; // -1 = izquierda, 1 = derecha
    return z;
  }

  actualizarMarcadores() {
    this.textoVidas.setText('Vida: ' + '♥'.repeat(this.vidas));
    this.textoZombies.setText('Zombies: ' + this.zombiesEliminados);
  }

  // Se llama cuando el jugador y un zombie se tocan.
  tocarZombie(jugador, zombie) {
    if (this.muerto) return;

    // ¿Le cayó encima? (va bajando y sus pies están cerca de la cabeza del zombie)
    const leCayoEncima =
      jugador.body.velocity.y > 0 && jugador.body.bottom - zombie.body.top < 14;

    if (leCayoEncima) {
      zombie.destroy();
      this.zombiesEliminados++;
      this.actualizarMarcadores();
      jugador.setVelocityY(-220); // rebote, como en Mario
      return;
    }

    if (this.invulnerable) return; // acaba de recibir daño: ignorar

    // Recibe daño
    this.vidas--;
    this.actualizarMarcadores();
    if (this.vidas <= 0) {
      this.morir();
      return;
    }

    // Empujón hacia atrás
    const direccion = jugador.x < zombie.x ? -1 : 1;
    jugador.setVelocity(direccion * 150, -200);
    this.golpeado = true;
    this.time.delayedCall(250, () => (this.golpeado = false));

    // Parpadeo durante ~1.6 s para indicar que es invulnerable
    this.invulnerable = true;
    this.tweens.add({
      targets: jugador,
      alpha: 0.3,
      duration: 100,
      yoyo: true,
      repeat: 7,
      onComplete: () => {
        jugador.setAlpha(1);
        this.invulnerable = false;
      },
    });
  }

  morir() {
    this.muerto = true;
    this.jugador.setVelocity(0, -200);
    this.jugador.setTint(0xff0000);
    this.add
      .text(ANCHO / 2, ALTO / 2 - 20, 'Te infectaron...', {
        fontFamily: 'monospace',
        fontSize: '24px',
        color: '#ff4444',
      })
      .setOrigin(0.5);
    // Después de 2 segundos, reinicia la escena.
    this.time.delayedCall(2000, () => this.scene.restart());
  }

  // update() corre ~60 veces por segundo.
  update() {
    // Los zombies caminan entre sus dos límites.
    this.zombies.getChildren().forEach((z) => {
      if (z.x <= z.minX) z.dir = 1;
      else if (z.x >= z.maxX) z.dir = -1;
      z.setVelocityX(z.dir * 40);
      z.setFlipX(z.dir < 0);
    });

    if (this.muerto || this.golpeado) return; // sin control del jugador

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
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: 900 }, debug: false },
  },
  scene: [EscenaPrueba],
};

new Phaser.Game(config);
