import Phaser from 'phaser';

// Lo que se ve en pantalla: 480x270 = 30x17 bloques de 16 px.
const ANCHO = 480;
const ALTO = 270;
const BLOQUE = 16;

// Con quién jugamos: http://localhost:5173/?personaje=mariana  (por defecto, Camilo).
// Es temporal: cuando llegue el multijugador, cada jugador tendrá el suyo.
const PERSONAJE =
  new URLSearchParams(window.location.search).get('personaje') === 'mariana'
    ? 'mariana'
    : 'camilo';

// El MUNDO es más grande que la pantalla: 80x40 bloques.
const COLUMNAS = 80;
const FILAS = 40;
const MUNDO_ANCHO = COLUMNAS * BLOQUE; // 1280 px
const MUNDO_ALTO = FILAS * BLOQUE;     // 640 px

class EscenaPrueba extends Phaser.Scene {
  constructor() {
    super('EscenaPrueba');
  }

  // preload() carga las imágenes ANTES de que empiece la escena.
  preload() {
    // Una "hoja de sprites": una sola imagen con 4 cuadros de 32x32 en fila.
    for (const nombre of ['camilo', 'mariana']) {
      this.load.spritesheet(nombre, `assets/personajes/${nombre}_caminar.png`, {
        frameWidth: 32,
        frameHeight: 32,
      });
    }
  }

  create() {
    // --- Estado del juego (se reinicia cada vez que empieza la escena) ----
    this.vidas = 3;
    this.zombiesEliminados = 0;
    this.invulnerable = false;
    this.golpeado = false;
    this.muerto = false;
    this.escalando = false; // true = está agarrado de una escalera

    this.crearTexturas();

    // --- Fondo con "parallax": se mueve más lento que el mundo ---------------
    this.fondo = this.add
      .tileSprite(0, 0, ANCHO, ALTO, 'fondo')
      .setOrigin(0)
      .setScrollFactor(0); // 0 = se queda pegado a la pantalla (no al mundo)

    // --- El mundo y la cámara --------------------------------------------------
    this.physics.world.setBounds(0, 0, MUNDO_ANCHO, MUNDO_ALTO);
    this.cameras.main.setBounds(0, 0, MUNDO_ANCHO, MUNDO_ALTO);

    // --- Construir el nivel ----------------------------------------------------
    this.plataformas = this.physics.add.staticGroup();
    this.escaleras = this.physics.add.staticGroup();
    this.construirNivel();

    // --- El jugador --------------------------------------------------------------
    // Camilo y Mariana: dibujo de 32x32, pero su "caja de choque" (hitbox) es más
    // pequeña y ajustada al cuerpo: 12 de ancho x 29 de alto, centrada en el dibujo.
    this.jugador = this.physics.add.sprite(40, MUNDO_ALTO - 48, PERSONAJE, 0);
    this.jugador.body.setSize(12, 29).setOffset(10, 2);
    this.jugador.setCollideWorldBounds(true);

    // Animación de caminar: los 4 cuadros en bucle (6 cuadros por segundo).
    if (!this.anims.exists('caminar')) {
      this.anims.create({
        key: 'caminar',
        frames: this.anims.generateFrameNumbers(PERSONAJE, { start: 0, end: 3 }),
        frameRate: 6,
        repeat: -1,
      });
    }
    this.physics.add.collider(this.jugador, this.plataformas);

    // La cámara sigue al jugador. Los números 0.1 suavizan el movimiento.
    this.cameras.main.startFollow(this.jugador, true, 0.1, 0.1);

    // --- Zombies -------------------------------------------------------------------
    this.zombies = this.physics.add.group();
    // (x, y, límite izquierdo, límite derecho)
    this.crearZombie(450, MUNDO_ALTO - 48, 300, 700);
    this.crearZombie(900, MUNDO_ALTO - 48, 800, 1200);
    this.crearZombie(250, 34 * BLOQUE - 40, 150, 370);
    this.crearZombie(500, 28 * BLOQUE - 40, 400, 700);
    this.crearZombie(750, 22 * BLOQUE - 40, 650, 900);
    this.physics.add.collider(this.zombies, this.plataformas);
    this.physics.add.overlap(this.jugador, this.zombies, this.tocarZombie, null, this);

    // --- Meta (arriba del todo) ----------------------------------------------------
    this.meta = this.physics.add.staticSprite(75 * BLOQUE + 8, 10 * BLOQUE - 16, 'meta');
    this.physics.add.overlap(this.jugador, this.meta, () => this.llegarALaMeta());

    // --- Teclado ---------------------------------------------------------------------
    this.flechas = this.input.keyboard.createCursorKeys();
    this.teclas = this.input.keyboard.addKeys('W,A,S,D,SPACE');

    // --- Marcadores (HUD): pegados a la pantalla con setScrollFactor(0) -----------
    const estilo = { fontFamily: 'monospace', fontSize: '10px', color: '#ffffff' };
    this.textoVidas = this.add.text(8, 6, '', estilo).setScrollFactor(0).setDepth(10);
    this.textoZombies = this.add.text(8, 20, '', estilo).setScrollFactor(0).setDepth(10);
    this.add
      .text(8, ALTO - 14, 'Mover: flechas/A-D · Saltar: Espacio · Escalera: ↑ ↓ / W S', {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#aaaaaa',
      })
      .setScrollFactor(0)
      .setDepth(10);
    this.actualizarMarcadores();
  }

  // ---------------------------------------------------------------------------
  // Texturas temporales (rectángulos de colores). Luego las cambiamos por tu arte.
  // ---------------------------------------------------------------------------
  crearTexturas() {
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    g.fillStyle(0x5c5c7a).fillRect(0, 0, BLOQUE, BLOQUE);
    g.lineStyle(1, 0x3a3a52).strokeRect(0, 0, BLOQUE, BLOQUE);
    g.generateTexture('bloque', BLOQUE, BLOQUE);

    g.clear();
    g.fillStyle(0x8a6f9e).fillRect(0, 0, 16, 32);
    g.fillStyle(0xff2222).fillRect(10, 6, 3, 3);
    g.generateTexture('zombie', 16, 32);

    // Escalera: dos barras laterales y un peldaño en el medio.
    g.clear();
    g.fillStyle(0xb5772b).fillRect(3, 0, 2, 16).fillRect(11, 0, 2, 16);
    g.fillRect(3, 3, 10, 2).fillRect(3, 11, 10, 2);
    g.generateTexture('escalera', BLOQUE, BLOQUE);

    // Meta: bloque dorado.
    g.clear();
    g.fillStyle(0xffd700).fillRect(0, 0, 16, 32);
    g.generateTexture('meta', 16, 32);

    // Fondo: cuadro oscuro con unos puntitos.
    g.clear();
    g.fillStyle(0x1a1a2e).fillRect(0, 0, 32, 32);
    g.fillStyle(0x2b2b4a).fillRect(6, 6, 2, 2).fillRect(22, 18, 2, 2);
    g.generateTexture('fondo', 32, 32);

    g.destroy();
  }

  // ---------------------------------------------------------------------------
  // El nivel se arma con dos ayudantes sencillos:
  //   bloques(...)  -> pone bloques sólidos
  //   escalera(...) -> pone una escalera
  // Todo se mide en BLOQUES (columna, fila), no en píxeles. La fila 0 es arriba.
  // ---------------------------------------------------------------------------
  construirNivel() {
    // Suelo (fila 39, todo el ancho)
    this.bloques(0, 39, COLUMNAS - 1, 39);

    // Plataformas, cada una con un HUECO por donde pasa la escalera.
    this.plataforma(8, 24, 34, 10);   // P1
    this.plataforma(22, 44, 28, 23);  // P2
    this.plataforma(36, 56, 22, 38);  // P3
    this.plataforma(50, 70, 16, 52);  // P4
    this.plataforma(62, 78, 10, 64);  // P5 (la de arriba)

    // Escaleras (columna, fila de arriba, fila de abajo).
    // Sobresalen 2 bloques por encima de cada plataforma para poder bajarse.
    this.escalera(10, 32, 38);
    this.escalera(23, 26, 33);
    this.escalera(38, 20, 27);
    this.escalera(52, 14, 21);
    this.escalera(64, 8, 15);
  }

  // Rellena un rectángulo de bloques (de columna c0,fila f0 a columna c1,fila f1).
  bloques(c0, f0, c1, f1) {
    for (let f = f0; f <= f1; f++) {
      for (let c = c0; c <= c1; c++) {
        this.plataformas.create(c * BLOQUE + BLOQUE / 2, f * BLOQUE + BLOQUE / 2, 'bloque');
      }
    }
  }

  // Una fila de bloques con un hueco en la columna 'hueco'.
  plataforma(c0, c1, fila, hueco) {
    for (let c = c0; c <= c1; c++) {
      if (c !== hueco) this.bloques(c, fila, c, fila);
    }
  }

  escalera(columna, filaArriba, filaAbajo) {
    for (let f = filaArriba; f <= filaAbajo; f++) {
      this.escaleras.create(columna * BLOQUE + BLOQUE / 2, f * BLOQUE + BLOQUE / 2, 'escalera');
    }
  }

  crearZombie(x, y, minX, maxX) {
    const z = this.zombies.create(x, y, 'zombie');
    z.minX = minX;
    z.maxX = maxX;
    z.dir = -1;
    return z;
  }

  actualizarMarcadores() {
    this.textoVidas.setText('Vida: ' + '♥'.repeat(this.vidas));
    this.textoZombies.setText('Zombies: ' + this.zombiesEliminados);
  }

  llegarALaMeta() {
    if (this.llego) return;
    this.llego = true;
    this.add
      .text(ANCHO / 2, ALTO / 2 - 20, '¡Llegaste a la cima!', {
        fontFamily: 'monospace',
        fontSize: '20px',
        color: '#ffd700',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(10);
  }

  // Se llama cuando el jugador y un zombie se tocan.
  tocarZombie(jugador, zombie) {
    if (this.muerto) return;

    const leCayoEncima =
      jugador.body.velocity.y > 0 && jugador.body.bottom - zombie.body.top < 14;

    if (leCayoEncima) {
      zombie.destroy();
      this.zombiesEliminados++;
      this.actualizarMarcadores();
      jugador.setVelocityY(-220);
      return;
    }

    if (this.invulnerable) return;

    this.vidas--;
    this.actualizarMarcadores();
    if (this.vidas <= 0) {
      this.morir();
      return;
    }

    const direccion = jugador.x < zombie.x ? -1 : 1;
    this.escalando = false;
    jugador.setVelocity(direccion * 150, -200);
    this.golpeado = true;
    this.time.delayedCall(250, () => (this.golpeado = false));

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
    this.jugador.body.allowGravity = true;
    this.jugador.setVelocity(0, -200);
    this.jugador.setTint(0xff0000);
    this.add
      .text(ANCHO / 2, ALTO / 2 - 20, 'Te infectaron...', {
        fontFamily: 'monospace',
        fontSize: '24px',
        color: '#ff4444',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(10);
    this.time.delayedCall(2000, () => {
      this.llego = false;
      this.scene.restart();
    });
  }

  // update() corre ~60 veces por segundo.
  update() {
    // El fondo se mueve a la mitad de velocidad que la cámara (efecto de profundidad).
    const cam = this.cameras.main;
    this.fondo.tilePositionX = cam.scrollX * 0.5;
    this.fondo.tilePositionY = cam.scrollY * 0.5;

    // Los zombies caminan entre sus dos límites.
    this.zombies.getChildren().forEach((z) => {
      if (z.x <= z.minX) z.dir = 1;
      else if (z.x >= z.maxX) z.dir = -1;
      z.setVelocityX(z.dir * 40);
      z.setFlipX(z.dir < 0);
    });

    if (this.muerto || this.golpeado) return;

    const izquierda = this.flechas.left.isDown || this.teclas.A.isDown;
    const derecha = this.flechas.right.isDown || this.teclas.D.isDown;
    const arriba = this.flechas.up.isDown || this.teclas.W.isDown;
    const abajo = this.flechas.down.isDown || this.teclas.S.isDown;
    const espacio = Phaser.Input.Keyboard.JustDown(this.teclas.SPACE);
    const cuerpo = this.jugador.body;

    // ¿Está tocando una escalera?
    let sobreEscalera = false;
    let escaleraTocada = null;
    let recienAgarrado = false;
    this.physics.overlap(this.jugador, this.escaleras, (jugador, escalera) => {
      sobreEscalera = true;
      escaleraTocada = escalera;
    });

    // ¿Hay escalera justo debajo de sus pies? (así sabemos si ↓ sirve para bajar)
    const hayEscaleraDebajo = this.escaleras
      .getChildren()
      .some((e) => Math.abs(e.x - this.jugador.x) < 12 && e.y - BLOQUE / 2 >= cuerpo.bottom - 2);

    if (!sobreEscalera) {
      if (this.escalando && cuerpo.velocity.y < 0) {
        // Llegó a la cima: da un saltito hacia un lado para quedar sobre la plataforma.
        this.escalando = false;
        cuerpo.allowGravity = true;
        // (el dibujo de Camilo mira a la izquierda; flipX = true significa que mira a la derecha)
        this.jugador.setVelocity(this.jugador.flipX ? 70 : -70, -120);
        this.golpeado = true; // "sin control" por un momento
        this.time.delayedCall(350, () => (this.golpeado = false));
        return;
      }
      this.escalando = false;
    } else if ((arriba || (abajo && hayEscaleraDebajo)) && !this.escalando) {
      this.escalando = true; // se agarra de la escalera
      this.escaleraActual = escaleraTocada; // recordamos de cuál se agarró
      this.jugador.setX(escaleraTocada.x); // se centra (cabe justo por el hueco del piso)
      recienAgarrado = true;
    }
    // Si llega al suelo, se suelta y puede caminar (salvo en el primer instante de
    // agarrarse, cuando todavía "recuerda" que pisaba la plataforma de al lado).
    if (!recienAgarrado && this.escalando && !arriba && cuerpo.blocked.down) {
      this.escalando = false;
    }

    if (this.escalando) {
      // En la escalera hay UNA sola posición: el centro de la escalera.
      // No hay gravedad ni movimiento lateral: solo sube o baja a velocidad constante.
      cuerpo.allowGravity = false;
      this.jugador.setX(this.escaleraActual.x);
      this.jugador.setVelocityX(0);
      this.jugador.setVelocityY(arriba ? -90 : abajo ? 90 : 0);
      if (arriba || abajo) {
        this.jugador.anims.play('caminar', true);
      } else {
        this.jugador.anims.stop();
        this.jugador.setFrame(0);
      }
      if (espacio) {
        // Salto para soltarse de la escalera (hacia el lado que estés pulsando).
        this.escalando = false;
        cuerpo.allowGravity = true;
        this.jugador.setVelocity(izquierda ? -90 : derecha ? 90 : 0, -260);
        if (izquierda) this.jugador.setFlipX(false);
        if (derecha) this.jugador.setFlipX(true);
      }
      return;
    }

    cuerpo.allowGravity = true;

    // El dibujo de Camilo mira a la IZQUIERDA, así que lo volteamos al ir a la derecha.
    if (izquierda) {
      this.jugador.setVelocityX(-120);
      this.jugador.setFlipX(false);
    } else if (derecha) {
      this.jugador.setVelocityX(120);
      this.jugador.setFlipX(true);
    } else {
      this.jugador.setVelocityX(0);
    }

    // Animación: en el aire = pose fija; caminando = animación; quieto = primer cuadro.
    if (!cuerpo.blocked.down) {
      this.jugador.anims.stop();
      this.jugador.setFrame(1);
    } else if (izquierda || derecha) {
      this.jugador.anims.play('caminar', true);
    } else {
      this.jugador.anims.stop();
      this.jugador.setFrame(0);
    }

    // Saltar: Espacio (o ↑/W cuando no hay escalera cerca).
    if ((espacio || arriba) && cuerpo.blocked.down) {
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
  roundPixels: true, // evita que el pixel art "tiemble" al mover la cámara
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

// Guardamos el juego en window.juego solo para poder inspeccionarlo desde la consola.
window.juego = new Phaser.Game(config);
