import Phaser from 'phaser';

// Lo que se ve en pantalla: 480x270 = 30x17 bloques de 16 px.
const ANCHO = 480;
const ALTO = 270;
const BLOQUE = 16;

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
      // Poses de frente (cuadro 0) y de espalda (cuadro 1).
      this.load.spritesheet(`${nombre}_poses`, `assets/personajes/${nombre}_poses.png`, {
        frameWidth: 32,
        frameHeight: 32,
      });
    }
  }

  create() {
    // --- Estado COMPARTIDO por los dos jugadores ------------------------------------
    this.vidas = 3;
    this.zombiesEliminados = 0;
    this.muerto = false;
    this.llego = false;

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

    // --- Zombies (se crean antes que los jugadores para poder vigilar el choque) --
    this.zombies = this.physics.add.group();
    // (x, y, límite izquierdo, límite derecho)
    this.crearZombie(450, MUNDO_ALTO - 48, 300, 700);
    this.crearZombie(900, MUNDO_ALTO - 48, 800, 1200);
    this.crearZombie(250, 34 * BLOQUE - 40, 150, 370);
    this.crearZombie(500, 28 * BLOQUE - 40, 400, 700);
    this.crearZombie(750, 22 * BLOQUE - 40, 650, 900);
    this.physics.add.collider(this.zombies, this.plataformas);

    // --- Meta (arriba del todo) ----------------------------------------------------
    this.meta = this.physics.add.staticSprite(75 * BLOQUE + 8, 10 * BLOQUE - 16, 'meta');

    // --- Los dos jugadores ------------------------------------------------------------
    // Provisional: los dos en el mismo teclado. Más adelante, cada uno en su computador.
    const KC = Phaser.Input.Keyboard.KeyCodes;
    const tecla = (codigo) => this.input.keyboard.addKey(codigo);
    this.jugadores = [
      this.crearJugador('camilo', 40, {
        izq: tecla(KC.LEFT),
        der: tecla(KC.RIGHT),
        arriba: tecla(KC.UP),
        abajo: tecla(KC.DOWN),
        saltar: tecla(KC.ENTER),
      }),
      this.crearJugador('mariana', 72, {
        izq: tecla(KC.A),
        der: tecla(KC.D),
        arriba: tecla(KC.W),
        abajo: tecla(KC.S),
        saltar: tecla(KC.SPACE),
      }),
    ];

    // La cámara sigue un punto invisible ubicado en el MEDIO entre los dos jugadores.
    this.puntoCamara = this.add.rectangle(40, MUNDO_ALTO - 48, 1, 1).setVisible(false);
    this.cameras.main.startFollow(this.puntoCamara, true, 0.1, 0.1);

    // --- Marcadores (HUD): pegados a la pantalla con setScrollFactor(0) -----------
    const estilo = { fontFamily: 'monospace', fontSize: '10px', color: '#ffffff' };
    this.textoVidas = this.add.text(8, 6, '', estilo).setScrollFactor(0).setDepth(10);
    this.textoZombies = this.add.text(8, 20, '', estilo).setScrollFactor(0).setDepth(10);
    const ayuda = { fontFamily: 'monospace', fontSize: '8px', color: '#aaaaaa' };
    this.add
      .text(8, ALTO - 24, 'Camilo: flechas · Enter salta · ↑↓ escalera', ayuda)
      .setScrollFactor(0)
      .setDepth(10);
    this.add
      .text(8, ALTO - 14, 'Mariana: A D · Espacio salta · W S escalera', ayuda)
      .setScrollFactor(0)
      .setDepth(10);
    this.actualizarMarcadores();
  }

  // ---------------------------------------------------------------------------
  // Crea un jugador. Cada uno tiene su PROPIO estado (si está en una escalera,
  // si lo acaban de golpear...) y sus propias teclas.
  // ---------------------------------------------------------------------------
  crearJugador(nombre, x, teclas) {
    // Dibujo de 32x32, pero la "caja de choque" (hitbox) es más pequeña y ajustada
    // al cuerpo: 12 de ancho x 29 de alto, centrada en el dibujo.
    const sprite = this.physics.add.sprite(x, MUNDO_ALTO - 48, nombre, 0);
    sprite.body.setSize(12, 29).setOffset(10, 2);
    sprite.setCollideWorldBounds(true);
    this.physics.add.collider(sprite, this.plataformas);

    // Animación de caminar: los 4 cuadros en bucle (6 cuadros por segundo).
    const animacion = `caminar-${nombre}`;
    if (!this.anims.exists(animacion)) {
      this.anims.create({
        key: animacion,
        frames: this.anims.generateFrameNumbers(nombre, { start: 0, end: 3 }),
        frameRate: 6,
        repeat: -1,
      });
    }

    const jugador = {
      nombre,
      sprite,
      teclas,
      animacion,
      mirando: false,        // true = mira a la derecha (los dibujos miran a la izquierda)
      // Cuántos píxeles se balancea de lado a lado al trepar. Mariana ya se nota por
      // su pelo asimétrico; Camilo es casi simétrico, así que lo movemos 1 píxel.
      balanceo: nombre === 'camilo' ? 1 : 0,
      escalando: false,      // true = está agarrado de una escalera
      escaleraActual: null,
      golpeado: false,       // true = sin control por un momento (empujón)
      invulnerable: false,   // true = acaba de recibir daño
    };

    this.physics.add.overlap(sprite, this.zombies, (s, zombie) =>
      this.tocarZombie(jugador, zombie)
    );
    this.physics.add.overlap(sprite, this.meta, () => this.llegarALaMeta());
    return jugador;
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

  // Se llama cuando un jugador y un zombie se tocan.
  tocarZombie(jugador, zombie) {
    if (this.muerto) return;
    const sprite = jugador.sprite;

    const leCayoEncima =
      sprite.body.velocity.y > 0 && sprite.body.bottom - zombie.body.top < 14;

    if (leCayoEncima) {
      zombie.destroy();
      this.zombiesEliminados++;
      this.actualizarMarcadores();
      sprite.setVelocityY(-220);
      return;
    }

    if (jugador.invulnerable) return;

    this.vidas--; // las vidas son compartidas
    this.actualizarMarcadores();
    if (this.vidas <= 0) {
      this.morir();
      return;
    }

    const direccion = sprite.x < zombie.x ? -1 : 1;
    jugador.escalando = false;
    sprite.setVelocity(direccion * 150, -200);
    jugador.golpeado = true;
    this.time.delayedCall(250, () => (jugador.golpeado = false));

    jugador.invulnerable = true;
    this.tweens.add({
      targets: sprite,
      alpha: 0.3,
      duration: 100,
      yoyo: true,
      repeat: 7,
      onComplete: () => {
        sprite.setAlpha(1);
        jugador.invulnerable = false;
      },
    });
  }

  morir() {
    this.muerto = true;
    for (const j of this.jugadores) {
      j.sprite.body.allowGravity = true;
      j.sprite.setVelocity(0, -200);
      j.sprite.setTint(0xff0000);
    }
    this.add
      .text(ANCHO / 2, ALTO / 2 - 20, 'Los infectaron...', {
        fontFamily: 'monospace',
        fontSize: '24px',
        color: '#ff4444',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(10);
    this.time.delayedCall(2000, () => this.scene.restart());
  }

  // update() corre ~60 veces por segundo.
  update() {
    // La cámara apunta al punto medio entre los dos jugadores.
    const [a, b] = this.jugadores.map((j) => j.sprite);
    this.puntoCamara.setPosition((a.x + b.x) / 2, (a.y + b.y) / 2);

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

    if (this.muerto) return;
    for (const j of this.jugadores) this.moverJugador(j);
  }

  // Controla a UN jugador: caminar, saltar, trepar escaleras y animarse.
  moverJugador(j) {
    if (j.golpeado) return;

    const sprite = j.sprite;
    const t = j.teclas;
    const izquierda = t.izq.isDown;
    const derecha = t.der.isDown;
    const arriba = t.arriba.isDown;
    const abajo = t.abajo.isDown;
    const saltar = Phaser.Input.Keyboard.JustDown(t.saltar);
    const cuerpo = sprite.body;

    // ¿Está tocando una escalera?
    let sobreEscalera = false;
    let escaleraTocada = null;
    let recienAgarrado = false;
    this.physics.overlap(sprite, this.escaleras, (s, escalera) => {
      sobreEscalera = true;
      escaleraTocada = escalera;
    });

    // ¿Hay escalera justo debajo de sus pies? (así sabemos si ↓ sirve para bajar)
    const hayEscaleraDebajo = this.escaleras
      .getChildren()
      .some((e) => Math.abs(e.x - sprite.x) < 12 && e.y - BLOQUE / 2 >= cuerpo.bottom - 2);

    if (!sobreEscalera) {
      if (j.escalando && cuerpo.velocity.y < 0) {
        // Llegó a la cima: da un saltito hacia un lado para quedar sobre la plataforma.
        j.escalando = false;
        cuerpo.allowGravity = true;
        // (los dibujos miran a la izquierda; flipX = true significa que miran a la derecha)
        sprite.setVelocity(j.mirando ? 70 : -70, -120);
        j.golpeado = true; // "sin control" por un momento
        this.time.delayedCall(350, () => (j.golpeado = false));
        return;
      }
      j.escalando = false;
    } else if ((arriba || (abajo && hayEscaleraDebajo)) && !j.escalando) {
      j.escalando = true; // se agarra de la escalera
      j.escaleraActual = escaleraTocada;
      sprite.setX(escaleraTocada.x); // se centra (cabe justo por el hueco del piso)
      recienAgarrado = true;
    }
    // Si llega al suelo, se suelta y puede caminar (salvo en el primer instante de
    // agarrarse, cuando todavía "recuerda" que pisaba la plataforma de al lado).
    if (!recienAgarrado && j.escalando && !arriba && cuerpo.blocked.down) {
      j.escalando = false;
    }

    if (j.escalando) {
      // En la escalera hay UNA sola posición: el centro de la escalera.
      // No hay gravedad ni movimiento lateral: solo sube o baja a velocidad constante.
      cuerpo.allowGravity = false;
      // Fase del balanceo: cambia de lado cada 180 ms (solo mientras sube o baja).
      const trepando = arriba || abajo;
      const fase = Math.floor(this.time.now / 180) % 2 === 0;
      const balanceo = trepando ? (fase ? -j.balanceo : j.balanceo) : 0;
      sprite.setX(j.escaleraActual.x + balanceo);
      sprite.setVelocityX(0);
      sprite.setVelocityY(arriba ? -90 : abajo ? 90 : 0);
      // En la escalera se ve de ESPALDA. Al subir o bajar alterna el lado (flipX)
      // cada 180 ms, como si moviera brazos y piernas; si se detiene, queda quieto.
      sprite.anims.stop();
      sprite.setTexture(`${j.nombre}_poses`, 1);
      sprite.setFlipX(trepando ? fase : false);
      if (saltar) {
        // Salto para soltarse de la escalera (hacia el lado que estés pulsando).
        j.escalando = false;
        cuerpo.allowGravity = true;
        sprite.setVelocity(izquierda ? -90 : derecha ? 90 : 0, -260);
        if (izquierda) j.mirando = false;
        if (derecha) j.mirando = true;
        sprite.setFlipX(j.mirando);
      }
      return;
    }

    cuerpo.allowGravity = true;

    // Los dibujos miran a la IZQUIERDA, así que los volteamos al ir a la derecha.
    if (izquierda) {
      sprite.setVelocityX(-120);
      j.mirando = false;
    } else if (derecha) {
      sprite.setVelocityX(120);
      j.mirando = true;
    } else {
      sprite.setVelocityX(0);
    }

    // Animación: en el aire = pose fija; caminando = animación; quieto = DE FRENTE.
    if (!cuerpo.blocked.down) {
      sprite.anims.stop();
      sprite.setTexture(j.nombre, 1);
      sprite.setFlipX(j.mirando);
    } else if (izquierda || derecha) {
      sprite.anims.play(j.animacion, true);
      sprite.setFlipX(j.mirando);
    } else {
      // Quieto, de frente: cada 700 ms se voltea la imagen, y así las sombras del
      // pelo "brillan" un poquito de lado a lado (igual que al trepar).
      sprite.anims.stop();
      sprite.setTexture(`${j.nombre}_poses`, 0);
      sprite.setFlipX(Math.floor(this.time.now / 700) % 2 === 0);
    }

    // Saltar: su tecla de salto (o ↑/W cuando no hay escalera cerca).
    if ((saltar || arriba) && cuerpo.blocked.down) {
      sprite.setVelocityY(-340);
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
