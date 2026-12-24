import { sonar } from './sonidos.js';
import { talla } from './tallas.js';
import Phaser from 'phaser';
import { MARIANA } from './modo.js';
import EscenaNoticiero from './noticiero.js';
import crearNivel2 from './nivel2.js';
import EscenaNivel3 from './nivel3.js';
import EscenaNivel4 from './nivel4.js';
import EscenaNivel5 from './nivel5.js';
import { ponerPausa } from './pausa.js';
import EscenaTirolesa from './tirolesa.js';
import EscenaKFC from './kfc.js';
import EscenaMio from './mio.js';
import EscenaViajeMio from './viaje-mio.js';
import EscenaLlegada from './llegada-soto.js';
import EscenaMansion from './mansion.js';
import EscenaRio from './rio.js';
import EscenaTorre from './torre.js';
import EscenaFinal from './final.js';
import { ZOMBIS_DE_MARIANA } from './zombis-nuevos.js';

// Lo que se ve en pantalla: 480x270 = 30x17 bloques de 16 px.
// (Antes 480x270. Con 400x225 todo se ve 20 % más grande, o sea "más zoom".)
// Modos para probar el juego (se agregan a la dirección):
//   ?solo    -> juega solo Camilo (una persona, flechas).
//   ?prueba  -> lo mismo + teclas de ayuda: 1-6 te llevan a cada parte del nivel,
//               G = espada, K = tarjeta, V = no recibir daño.
const PARAMS = new URLSearchParams(window.location.search);
const PRUEBA = PARAMS.has('prueba');
const SOLO = PARAMS.has('solo') || PRUEBA;
// El noticiero sale antes del Nivel 1. En modo ?prueba se salta (para verlo: ?prueba&noticiero).
const CON_NOTICIERO = !PRUEBA || PARAMS.has('noticiero');

const ANCHO = 400;
const ALTO = 225;
const BLOQUE = 16;

// El Nivel 1 son tus 12 tramos de arte/tramos_hd (cada uno sobre un pedazo de tu mapa general).
// Las medidas de abajo están en PÍXELES DE LA IMAGEN
// (tu mapa x4 = 5984 x 2560) y P() las pasa al mundo del juego (ESC = 0.25).
// El archivo del juego, mapa1.webp, mide 4488 x 1920: tiene 3 píxeles por cada uno del mundo.
const ESC = 0.25;
const DANO_PISOTON = 0.5; // un zombi tiene 4 de salud: el puño quita 1 y el pisotón la mitad
const IMAGEN_ANCHO = 5984;
const IMAGEN_ALTO = 2560;
const MUNDO_ANCHO = Math.round(IMAGEN_ANCHO * ESC); // 1496 px
const MUNDO_ALTO = Math.round(IMAGEN_ALTO * ESC);   // 640 px
// El juego se dibuja con 3 píxeles de pantalla por cada píxel del mundo (antes 1): así se
// ve el detalle del mapa. ANCHO x ALTO sigue siendo lo que se alcanza a ver del mundo.
const ZOOM = 3;
const ESC_TEXTURA = 1 / ZOOM; // los .png del mapa y de la reja tienen 3 px por píxel del mundo
// Convierte una medida de la imagen original a una medida del mundo.
const P = (v) => v * ESC;

// Tamaño de los dibujos. Estos números hacen que cada cuadrito del dibujo mida un número
// entero de píxeles en pantalla (x ZOOM), para que no se vean deformes.
const TAMANO_PERSONAJE = 8 / 3; // jugadores: unos 77 px de alto en el mundo
const ALTO_ZOMBI = 80; // lo que mide de alto cualquier zombi normal
const ESCALA_MARLON = 8 / 3;    // Marlon es el jefe: más grande que los jugadores
const ESCALA_SOTO = 2;
// Los zombis nuevos (pelo azul y castaño) vienen en cuadros de 48x64, más detallados.
const ZOMBIS_NUEVOS = ['zombi_azul', 'zombi_castano'];

// --- Combate ------------------------------------------------------------------------
// Vida de cada jugador (su propia barra). Un zombi le quita 20 (5 golpes la vacían) y
// Marlon 30. Cuando la barra de uno llega a 0, el equipo pierde UNA de las 3 vidas.
const SALUD_JUGADOR = 100;
const DANO_ZOMBI = 20;
const DANO_MARLON = 30;
// Persecución: un zombi que ve a un jugador en su mismo piso a menos de ALCANCE_VISTA px
// (más o menos media pantalla) deja de patrullar y va a por él.
const ALCANCE_VISTA = 190;
const VELOCIDAD_PERSECUCION = 62; // los jugadores corren a 120

// Vida de los enemigos, en "puntos". Un puño quita 1: el zombi aguanta 4 golpes.
const SALUD_ZOMBI = 4;
const SALUD_MARLON = 15;
// Las armas. `cuadro` es el dibujo dentro de `<nombre>_ataque` (0 puño, 1 espada, 2 pistola);
// `alcance` y `dano` están en px del mundo y en puntos de vida; los tiempos, en milisegundos.
// La pistola (cuadro 2) llega más adelante, con munición.
const ARMAS = {
  puno: { nombre: 'Puños', cuadro: 0, dano: 1, alcance: 24, impacto: 90, duracion: 280, espera: 150 },
  // La espada (sale de la maleta de Soto): pega 3 y es la única que le hace daño a Marlon.
  espada: { nombre: 'Espada', cuadro: 1, dano: 3, alcance: 30, impacto: 110, duracion: 320, espera: 180 },
};

// Alturas de los pisos (donde pisan los pies), medidas sobre la imagen.
const PLANTA_BAJA = 2372;
const SEGUNDO = 1644;
const TERCERO_IZQ = 896;   // balcón de Soto y la maleta (más bajo que el pasillo de la derecha)
const TERCERO_DER = 748;   // pasillo de la puerta B-301

// La escalera de mano (de palo) del extremo izquierdo: sube del segundo piso al balcón de
// Soto. `mitad` es la mitad del hueco que lleva el piso del balcón (por ahí se trepa).
const ESCALERA_MANO = { x: 416, mitad: 70 };

// Paredes invisibles para que nadie se caiga por el borde de cada piso:
// [x, desde y, hasta y, lado]: medidos sobre la imagen. Sin 'lado' la pared queda hacia la
// derecha de x; con 'izq', hacia la izquierda.
const PAREDES = [
  [170, SEGUNDO - 400, SEGUNDO],            // segundo piso, extremo izquierdo
  [5850, SEGUNDO - 400, SEGUNDO, 'izq'],    // segundo piso, extremo derecho
  [180, TERCERO_IZQ - 400, TERCERO_IZQ],    // balcón de Soto, extremo izquierdo
  [1960, TERCERO_IZQ - 400, TERCERO_IZQ, 'izq'], // balcón de Soto, extremo derecho
  [3248, TERCERO_DER - 400, TERCERO_DER, 'izq'], // tercer piso, junto a las escaleras
  [5760, TERCERO_DER - 400, TERCERO_DER, 'izq'], // tercer piso (B-301), extremo derecho
];

// La reja del pasillo de salida, en la planta baja (A-114). Medidas sobre la imagen.
// (Es solo la capa de BARROTES; lo que hay detrás ya está dibujado en el mapa.)
const REJA = { x: 3387, y: 1880, ancho: 1224, alto: 464 };
// El lector de tarjetas, pegado al pilar a la IZQUIERDA de la reja (sobre la imagen).
const LECTOR = { x: 3290, y: 2220 };
// Zona de salida (el pasillo): los DOS jugadores deben estar dentro, con la reja abierta.
const SALIDA = { desde: 3440, hasta: 4560 };

// Soto espera en el balcón de la maleta (3.er piso, izquierda). Medidas sobre la imagen.
const SOTO = { x: 840, y: TERCERO_IZQ };

// Mensaje de texto al empezar el nivel (escena importante: el juego se pausa).
// La escena de antes del mensaje de Soto: solo Camilo y Mariana.
const DIALOGO_INICIO = [
  ['Camilo', 'Amor, tenemos que salir de aquí, mi trabajo de Aplicadas se está haciendo realidad.'],
  ['Mariana', 'Amore, al menos te fue re bien. ¿Ahora cómo salimos de aquí?'],
];
// La escena de entrada al Nivel 2 (sale al superar el Nivel 1).
const DIALOGO_NIVEL2 = [
  ['Camilo', '¡Eso estuvo súper, súper difícil! Casi morimos.'],
  ['Mariana', 'Tenemos que llegar rápido. Amor, yo tengo una maleta llena de armas en el carro de mi papá...'],
  ['Mariana', '...pero está en el F, al otro lado de la universidad, ¡y todo está lleno de zombis! Tenemos que llegar hasta allá.'],
  ['Camilo', 'Amor, ¿por qué tienes armas en el carro en la universidad?'],
  ['Mariana', 'Amor, por si había un apocalipsis zombi. ¿Ves que yo soy muy precavida?'],
  ['Camilo', 'Sí, ajá... Entonces vamos al carro.'],
  ['Mariana', 'Pero por arriba no se puede pasar. Vamos por las alcantarillas, salen justo al lado del F.'],
  ['Camilo', '¿Por las alcantarillas? Qué asco... Bueno, tú primero.'],
];
const DIALOGO_MENSAJE = [
  ['Soto', '¡Holaaaaaa!'],
  // Cada mensaje es corto para que quepa en la pantallita del celular.
  ['Soto', '¡Camilo, Mariana! Estoy en el tercer piso, en el balcón del lado izquierdo.'],
  ['Soto', 'Suban por la escalera de mano, al fondo del segundo piso.'],
  ['Soto', 'Conseguí una maleta con armas. ¡Suban ya, hay zombis por todo el edificio!'],
];
// La charla cuando llegan hasta él.
const DIALOGO_SOTO = [
  ['Soto', '¡Por fin llegan! Esta es la maleta. Tomen, una espada para cada uno.'],
  ['Mariana', 'Menos mal, Soto. Ya no podía más a puño limpio.'],
  ['Soto', 'Cuidado: al abrirla sonó la alarma. Van a salir más zombis en el segundo piso.'],
  ['Soto', 'La reja de abajo solo abre con la tarjeta de acceso. La tiene el profesor Marlon, en el salón B-301.'],
  ['Camilo', '¿Marlon? ¿Nuestro profesor Marlon?'],
  ['Soto', 'Ya no es el mismo. Con los puños no le harán nada, pero con la espada sí. ¡Suerte!'],
];

// Pisos por donde se camina: [desde x, hasta x, altura y].
// El balcón de Soto lleva un HUECO por donde sube la escalera de mano.
const PISOS = [
  [0, IMAGEN_ANCHO, PLANTA_BAJA],              // planta baja
  [170, 5850, SEGUNDO],                        // segundo piso
  [3248, 5760, TERCERO_DER],                   // tercer piso, lado derecho (B-301)
  [180, ESCALERA_MANO.x - ESCALERA_MANO.mitad, TERCERO_IZQ],  // balcón de Soto (izquierda del hueco)
  [ESCALERA_MANO.x + ESCALERA_MANO.mitad, 1960, TERCERO_IZQ], // balcón de Soto (derecha del hueco)
];

// Escaleras en diagonal: del extremo de ABAJO (x0, y0) al extremo de ARRIBA (x1, y1).
const RAMPAS = [
  { x0: 4655, y0: PLANTA_BAJA, x1: 5630, y1: SEGUNDO },   // planta baja -> segundo piso (derecha)
  // (arriba hay una pared, así que también se baja simplemente caminando hacia la escalera)
  { x0: 2040, y0: SEGUNDO, x1: 3260, y1: TERCERO_DER, bajaCaminando: true }, // 2.º -> 3.er piso (centro)
];

// Ya no hay "pasos" detrás de pilares: las dos escaleras se ven completas.
const PASOS = [];

class EscenaPrueba extends Phaser.Scene {
  constructor(clave = 'EscenaPrueba') {
    super(clave);
  }

  // preload() carga las imágenes ANTES de que empiece la escena.
  preload() {
    this.load.image('mapa1', 'assets/niveles/mapa1.webp');
    this.load.image('campus', 'assets/niveles2/wonka.webp'); // fondo de la charla del Nivel 2
    this.load.image('reja', 'assets/niveles/reja2.png');
    this.load.image('telefono', 'assets/ui/telefono.png'); // el celular del mensaje de Soto
    // El zombi, de LADO y en píxeles exactos: 7 cuadros de 34x38.
    //   0 = quieto · 1 a 4 = caminar · 5 = ataque (brazos extendidos) · 6 = golpe. Mira a la IZQUIERDA.
    this.load.spritesheet('zombi', 'assets/personajes/zombi.png', {
      frameWidth: 34,
      frameHeight: 38,
    });
    // Otros dos zombis (la chica de pelo castaño y el del balde): mismos 7 cuadros, de 34x42.
    for (const v of ['zombi_chica', 'zombi_balde']) {
      this.load.spritesheet(v, `assets/personajes/${v}.png`, { frameWidth: 34, frameHeight: 42 });
    }
    for (const v of ZOMBIS_DE_MARIANA) {
      this.load.spritesheet(v, `assets/personajes/${v}.png`, { frameWidth: 44, frameHeight: 44 });
    }
    for (const v of ZOMBIS_NUEVOS) {
      this.load.spritesheet(v, `assets/personajes/${v}.png`, { frameWidth: 48, frameHeight: 64 });
    }
    // Soto (el amigo de la maleta): 7 cuadros de 24x47, miran a la DERECHA.
    //   0 = de frente · 1 a 4 = caminar · 5 = golpeado · 6 = pulgar arriba
    // El beso final de Camilo y Mariana: 5 cuadros de 46x59 (0-1 abrazados, 2-3 beso, 4 sonrisa).
    this.load.spritesheet('beso', 'assets/personajes/beso.png', { frameWidth: 46, frameHeight: 59 });
    this.load.spritesheet('soto', 'assets/personajes/soto.png', { frameWidth: 24, frameHeight: 47 });
    // Marlon (jefe #1), de LADO y en píxeles exactos: cuadros de 30x36.
    //   0 = quieto con la regla · 1 a 4 = caminar · 5 = ataque con la regla · 6 = golpe
    // Mira a la IZQUIERDA.
    this.load.spritesheet('marlon', 'assets/personajes/marlon.png', {
      frameWidth: 30,
      frameHeight: 36,
    });
    // Una "hoja de sprites": una sola imagen con 4 cuadros de 32x32 en fila.
    for (const nombre of ['camilo', 'mariana']) {
      this.load.spritesheet(nombre, `assets/personajes/${nombre}_caminar.png`, {
        frameWidth: 32,
        frameHeight: 32,
      });
      // Pose de ESPALDA (cuadro 1): solo se usa en las escaleras verticales.
      // (El cuadro 0, de frente, ya no se usa: siempre están de lado.)
      this.load.spritesheet(`${nombre}_poses`, `assets/personajes/${nombre}_poses.png`, {
        frameWidth: 32,
        frameHeight: 32,
      });
      // Cuadros de ATAQUE (48x32): 0 puño · 1 espada · 2 pistola. Miran a la DERECHA y
      // los pies quedan en la columna 16, fila 29 de cada cuadro.
      this.load.spritesheet(`${nombre}_ataque`, `assets/personajes/${nombre}_ataque.png`, {
        frameWidth: 48,
        frameHeight: 32,
      });
    }
  }

  // Al reiniciar el nivel por perder una vida, las vidas que quedan pasan por aquí.
  init(datos) {
    this.vidasInicial = datos && datos.vidas ? datos.vidas : 3;
    this.esReinicio = !!(datos && datos.reinicio); // si perdió una vida, no repite el mensaje
  }

  create() {
    // --- Estado COMPARTIDO por los dos jugadores ------------------------------------
    this.vidas = this.vidasInicial;
    this.zombiesEliminados = 0;
    this.muerto = false;
    this.llego = false;
    this.rejaAbierta = false;
    this.pasandoTarjeta = false;
    this.salio = false;
    this.enDialogo = false;
    this.sotoHablo = false;

    this.mundoAncho = MUNDO_ANCHO;
    this.mundoAlto = MUNDO_ALTO;
    this.terminando = false;
    this.crearTexturas();

    // --- El edificio de fondo (tu imagen). No es pixel art puro, así que le pedimos
    // suavizado en vez del modo "pixelado" del resto del juego.
    this.textures.get('mapa1').setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.textures.get('reja').setFilter(Phaser.Textures.FilterMode.LINEAR);

    this.prepararTextos();
    this.crearAnimaciones();
    this.add.image(0, 0, 'mapa1').setOrigin(0).setScale(ESC_TEXTURA).setDepth(-10);

    // --- El mundo y la cámara --------------------------------------------------
    this.physics.world.setBounds(0, 0, MUNDO_ANCHO, MUNDO_ALTO);
    // La cámara amplía x3 desde la esquina de arriba a la izquierda; así los marcadores se
    // siguen ubicando en coordenadas de 400 x 225.
    this.cameras.main.setOrigin(0, 0).setZoom(ZOOM);

    // --- Construir el nivel ----------------------------------------------------
    this.plataformas = this.physics.add.staticGroup();
    this.escaleras = this.physics.add.staticGroup();
    this.construirNivel();

    // --- Zombies (se crean antes que los jugadores para poder vigilar el choque) --
    this.zombies = this.physics.add.group();
    // (altura del piso, límite izquierdo, límite derecho): medidas sobre la imagen.
    // (piso, desde x, hasta x de su ronda, dibujo). Patrullan hasta que ven a un jugador.
    this.crearZombie(PLANTA_BAJA, 700, 1500);                 // planta baja, cerca del inicio
    this.crearZombie(PLANTA_BAJA, 1900, 2700, 'zombi_azul');
    this.crearZombie(PLANTA_BAJA, 2800, 3300, 'zombi_pelirroja'); // por los botes de basura
    this.crearZombie(PLANTA_BAJA, 3600, 4300);                // frente a la reja
    this.crearZombie(SEGUNDO, 500, 1200, 'zombi_cajero');      // segundo piso, sala verde
    this.crearZombie(SEGUNDO, 1300, 1900, 'zombi_rosa');
    this.crearZombie(SEGUNDO, 3300, 4100);                    // después de las escaleras
    this.crearZombie(SEGUNDO, 4300, 5100, 'zombi_balde');
    this.crearZombie(TERCERO_IZQ, 1250, 1900, 'zombi_chica'); // el balcón de la maleta
    this.crearZombie(TERCERO_DER, 3500, 4100, 'zombi_abuelo');                // pasillo de B-301
    this.crearMarlon(TERCERO_DER, 4400, 5100);                // Marlon, cerca de B-301
    // Oleadas: cuando un jugador pasa por la línea x de ese piso, aparecen más zombis
    // (una sola vez) y salen directo a atacar.
    this.oleadas = [
      { piso: PLANTA_BAJA, x: 1900, zombis: [[2900, 'zombi'], [3100, 'zombi_pelirroja']] },
      { piso: PLANTA_BAJA, x: 3400, zombis: [[4500, 'zombi_cajero'], [4700, 'zombi_repartidor']] },
      { piso: SEGUNDO, x: 800, zombis: [[1900, 'zombi_calvo'], [2100, 'zombi_balde']] },
      { piso: SEGUNDO, x: 3500, zombis: [[4700, 'zombi_abuelo'], [4900, 'zombi_triangulo']] },
    ];
    this.physics.add.collider(this.zombies, this.plataformas);

    // --- La tarjeta de acceso (la suelta Marlon) y el lector junto a la reja -------------
    this.tarjetas = this.physics.add.group();
    this.physics.add.collider(this.tarjetas, this.plataformas);
    this.tieneTarjeta = false;
    const lector = this.add.graphics().setDepth(-7);
    lector.fillStyle(0x222222, 1).fillRect(P(LECTOR.x) - 4, P(LECTOR.y) - 7, 8, 14);
    lector.lineStyle(1, 0xbbbbbb, 1).strokeRect(P(LECTOR.x) - 4, P(LECTOR.y) - 7, 8, 14);
    this.ledLector = this.add.rectangle(P(LECTOR.x), P(LECTOR.y) - 3, 4, 4, 0xff3333).setDepth(-6);
    this.tweens.add({ targets: this.ledLector, alpha: 0.3, duration: 500, yoyo: true, repeat: -1 });
    this.pistaLector = this.add
      .text(P(LECTOR.x), P(LECTOR.y) - 20, 'Lector de tarjeta', {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#ffffff',
        backgroundColor: '#000000aa',
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(6)
      .setVisible(false);

    this.crearJugadores();
    // La cámara sigue un punto invisible ubicado en el MEDIO entre los dos jugadores.
    this.seguirCamara(1);

    this.crearMarcadores();

    // --- Soto, esperando en el balcón de la maleta (3.er piso, a la izquierda) ---------
    this.soto = this.add.sprite(P(SOTO.x), P(SOTO.y), 'soto', 2).setOrigin(0.5, 1).setScale(ESCALA_SOTO).setDepth(3);
    const KC = Phaser.Input.Keyboard.KeyCodes;
    this.teclasAvanzar = [KC.ENTER, KC.SPACE].map((c) => this.input.keyboard.addKey(c));
    // Mensaje de texto de Soto al empezar el nivel (solo la primera vez, no al reintentar).
    if (!this.esReinicio) {
      const mensaje = () => this.iniciarDialogo(DIALOGO_MENSAJE, null, true);
      // (En ?prueba se salta la escena, igual que el noticiero.)
      if (CON_NOTICIERO) this.escenaDeCharla(DIALOGO_INICIO, mensaje);
      else this.time.delayedCall(400, mensaje);
    }
  }

  prepararTextos() {
    // Las letras se dibujan con el mismo detalle que la pantalla (si no, se verían borrosas).
    if (!this.textosNitidos) {
      this.textosNitidos = true;
      const crearTexto = this.add.text;
      this.add.text = (x, y, texto, estilo) => crearTexto.call(this.add, x, y, texto, { resolution: ZOOM, ...estilo });
    }
  }

  // Crea una animación solo si no existe (las comparten los dos niveles).
  animacion(datos) {
    if (!this.anims.exists(datos.key)) this.anims.create(datos);
  }

  crearAnimaciones() {
    this.animacion({
      key: 'marlon-caminar',
      frames: this.anims.generateFrameNumbers('marlon', { start: 1, end: 4 }),
      frameRate: 6,
      repeat: -1,
    });
    for (const v of ['zombi_chica', 'zombi_balde', ...ZOMBIS_NUEVOS, ...ZOMBIS_DE_MARIANA]) {
      this.animacion({
        key: v + '-caminar',
        frames: this.anims.generateFrameNumbers(v, { start: 1, end: 4 }),
        frameRate: 6,
        repeat: -1,
      });
    }
    this.animacion({
      key: 'zombi-caminar',
      frames: this.anims.generateFrameNumbers('zombi', { start: 1, end: 4 }),
      frameRate: 6,
      repeat: -1,
    });
  }

  crearJugadores() {
    // --- Los dos jugadores ------------------------------------------------------------
    // Provisional: los dos en el mismo teclado. Más adelante, cada uno en su computador.
    const KC = Phaser.Input.Keyboard.KeyCodes;
    const tecla = (codigo) => this.input.keyboard.addKey(codigo);
    this.jugadores = [
      this.crearJugador('camilo', P(300), {
        izq: tecla(KC.LEFT),
        der: tecla(KC.RIGHT),
        arriba: tecla(KC.UP),
        abajo: tecla(KC.DOWN),
        saltar: tecla(KC.ENTER),
        golpear: tecla(KC.SHIFT),
      }),
      this.crearJugador('mariana', P(400), {
        izq: tecla(KC.A),
        der: tecla(KC.D),
        arriba: tecla(KC.W),
        abajo: tecla(KC.S),
        saltar: tecla(KC.SPACE),
        golpear: tecla(KC.F),
      }),
    ];

    if (SOLO) {
      // Una sola persona: Mariana no existe.
      const sobra = this.jugadores.pop();
      sobra.sprite.destroy();
      sobra.imagenAtaque.destroy();
    }
    if (MARIANA) this.inmortal = true;
    this.puntoCamara = this.add.rectangle(P(350), P(PLANTA_BAJA - 40), 1, 1).setVisible(false);
  }

  crearMarcadores() {
    // --- Marcadores (HUD): pegados a la pantalla con setScrollFactor(0) -----------
    const estilo = { fontFamily: 'monospace', fontSize: '10px', color: '#ffffff' };
    this.textoVidas = this.add.text(8, 6, '', estilo).setScrollFactor(0).setDepth(10);
    this.textoZombies = this.add.text(8, 20, '', estilo).setScrollFactor(0).setDepth(10);
    this.textoObjetivo = this.add
      .text(8, 34, '', { fontFamily: 'monospace', fontSize: '7px', color: '#ffe08a', backgroundColor: '#00000099', padding: { x: 2, y: 1 }, wordWrap: { width: 190 } })
      .setScrollFactor(0)
      .setDepth(10);
    this.setObjetivo('Suban por la escalera de mano (segundo piso, a la izquierda): Soto los espera con la maleta');
    // Barras de vida de los dos jugadores (arriba a la derecha): nombre + barra.
    this.hudBarras = this.add.graphics().setScrollFactor(0).setDepth(10);
    this.jugadores.forEach((j, i) => {
      j.textoNombre = this.add.text(ANCHO - 200, 6 + i * 14, '', estilo).setScrollFactor(0).setDepth(10);
    });
    // Barras de los enemigos: un solo dibujo que se rehace en cada cuadro.
    this.barrasEnemigos = this.add.graphics().setDepth(6);
    const ayuda = { fontFamily: 'monospace', fontSize: '8px', color: '#aaaaaa' };
    this.add
      .text(8, ALTO - 24, 'Camilo: flechas · Enter salta · Shift golpea', ayuda)
      .setScrollFactor(0)
      .setDepth(10);
    if (!SOLO) {
      this.add
        .text(8, ALTO - 14, 'Mariana: A D W S · Espacio salta · F golpea', ayuda)
        .setScrollFactor(0)
        .setDepth(10);
    }
    if (PRUEBA) {
      this.add
        .text(8, ALTO - 14, 'PRUEBA: 1-6 ir a · 7 final · G espada · K tarjeta · V inmortal', { ...ayuda, color: '#ffcc66' })
        .setScrollFactor(0)
        .setDepth(10);
      const KC2 = Phaser.Input.Keyboard.KeyCodes;
      this.teclasPrueba = {};
      for (const n of ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'G', 'K', 'V']) {
        this.teclasPrueba[n] = this.input.keyboard.addKey(KC2[n]);
      }
    }
    this.actualizarMarcadores();
  }

  // ---------------------------------------------------------------------------
  // ESCENAS DE TEXTO (importantes): el juego se pausa, se muestra una caja abajo y se
  // avanza con Enter o Espacio. `lineas` = [[quién, texto], ...].
  // ---------------------------------------------------------------------------
  iniciarDialogo(lineas, alTerminar, esMensaje = false) {
    if (this.enDialogo) return;
    this.enDialogo = true;
    this.dialogoLineas = lineas;
    this.dialogoPos = 0;
    this.dialogoFin = alTerminar;
    this.dialogoDesde = this.time.now;
    this.dialogoEsMensaje = false;
    this.physics.world.pause();
    for (const j of this.jugadores) {
      j.sprite.anims.stop();
      j.sprite.setTexture(j.nombre, 0);
    }
    for (const z of this.zombies.getChildren()) z.anims.pause();
    if (esMensaje) {
      this.crearCelular();
      this.mostrarLineaDialogo();
      return;
    }
    const caja = this.add.container(0, 0).setScrollFactor(0).setDepth(20);
    const fondo = this.add.graphics();
    fondo.fillStyle(esMensaje ? 0x10223a : 0x000000, 0.88).fillRect(8, ALTO - 62, ANCHO - 16, 54);
    fondo.lineStyle(1, esMensaje ? 0x58c4ff : 0xffffff, 1).strokeRect(8, ALTO - 62, ANCHO - 16, 54);
    this.dialogoNombre = this.add.text(14, ALTO - 58, '', { fontFamily: 'monospace', fontSize: '9px', color: '#ffd54a' });
    this.dialogoTexto = this.add.text(14, ALTO - 46, '', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#ffffff',
      wordWrap: { width: ANCHO - 32 },
      lineSpacing: 2,
    });
    this.dialogoPista = this.add
      .text(ANCHO - 14, ALTO - 18, '▼ Enter', { fontFamily: 'monospace', fontSize: '8px', color: '#aaaaaa' })
      .setOrigin(1, 0);
    caja.add([fondo, this.dialogoNombre, this.dialogoTexto, this.dialogoPista]);
    this.dialogoCaja = caja;
    this.dialogoEsMensaje = esMensaje;
    this.mostrarLineaDialogo();
  }

  // Escena de videojuego: fondo de rayos, los dos en grande y una caja para lo que dicen.
  // Usa el mismo sistema de diálogos (Enter o Espacio para seguir).
  // `foto`: si se da, el fondo es esa imagen en vez de los rayos.
  escenaDeCharla(lineas, alTerminar, foto) {
    this.enDialogo = true;
    this.dialogoLineas = lineas;
    this.dialogoPos = 0;
    this.dialogoDesde = this.time.now;
    this.dialogoEsMensaje = false;
    this.physics.world.pause();
    for (const z of this.zombies.getChildren()) z.anims.pause();

    const cx = ANCHO / 2;
    const cy = 92;
    const caja = this.add.container(0, 0).setScrollFactor(0).setDepth(40); // tapa todo, incluso el final
    const fondo = this.add.rectangle(0, 0, ANCHO, ALTO, 0x1a0f33).setOrigin(0);
    // Rayos de luz que salen del centro y giran despacio.
    const rayos = this.add.graphics({ x: cx, y: cy }).fillStyle(0x432470, 1);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const b = a + Math.PI / 18;
      rayos.fillTriangle(0, 0, Math.cos(a) * 340, Math.sin(a) * 340, Math.cos(b) * 340, Math.sin(b) * 340);
    }
    const camilo = this.add.sprite(96, ALTO - 62, 'camilo', 0).setOrigin(0.5, 1).setScale(4).setFlipX(true);
    const mariana = this.add.sprite(ANCHO - 96, ALTO - 62, 'mariana', 0).setOrigin(0.5, 1).setScale(4);
    const marco = this.add.graphics();
    marco.fillStyle(0x000000, 0.9).fillRect(8, ALTO - 62, ANCHO - 16, 54);
    marco.lineStyle(1, 0xffffff, 1).strokeRect(8, ALTO - 62, ANCHO - 16, 54);
    this.dialogoNombre = this.add.text(14, ALTO - 58, '', { fontFamily: 'monospace', fontSize: '9px', color: '#ffd54a' });
    this.dialogoTexto = this.add.text(14, ALTO - 46, '', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#ffffff',
      wordWrap: { width: ANCHO - 32 },
      lineSpacing: 2,
    });
    const pista = this.add
      .text(ANCHO - 14, ALTO - 18, '▼ Enter', { fontFamily: 'monospace', fontSize: '8px', color: '#aaaaaa' })
      .setOrigin(1, 0);
    let decorado = rayos;
    if (foto) {
      this.textures.get(foto).setFilter(Phaser.Textures.FilterMode.LINEAR);
      // Un poco más grande que la pantalla, para que al acercarse no se vean los bordes.
      decorado = this.add.image(cx, ALTO / 2, foto).setDisplaySize(500, 282);
      rayos.setVisible(false);
    }
    // El "plano" (rayos y personajes) va aparte para poder acercarlo sin mover la caja de texto.
    const plano = this.add.container(0, 0, [decorado, camilo, mariana]);
    caja.add([fondo, plano, marco, this.dialogoNombre, this.dialogoTexto, pista]);
    this.dialogoCaja = caja;

    const giro = this.tweens.add({ targets: rayos, angle: 360, duration: 40000, repeat: -1 });
    // Acercamiento a la cara de quien habla (queda en el centro, arriba de la caja).
    this.enfocar = (quien) => {
      const persona = quien === 'Camilo' ? camilo : mariana;
      const zoom = 1.8;
      this.tweens.add({
        targets: plano,
        scale: zoom,
        x: cx - persona.x * zoom,
        y: 80 - 68 * zoom,
        duration: 450,
        ease: 'Sine.easeInOut',
      });
    };
    this.dialogoFin = () => {
      giro.stop();
      this.enfocar = null;
      alTerminar();
    };
    this.mostrarLineaDialogo();
  }

  // El mensaje de texto se ve en un CELULAR (estilo Nokia, con tu dibujo) en medio de la
  // pantalla: cada Enter muestra el siguiente mensaje de Soto y el último Enter lo guarda.
  crearCelular() {
    const ancho = 142;
    const x = Math.round((ANCHO - ancho) / 2);
    const y = 4;
    const caja = this.add.container(0, 0).setScrollFactor(0).setDepth(20);
    const fondo = this.add.graphics().fillStyle(0x000000, 0.6).fillRect(0, 0, ANCHO, ALTO);
    const tel = this.add.image(x, y, 'telefono').setOrigin(0);
    // La pantalla del dibujo trae un texto en inglés: la tapamos con el color de su pantalla.
    const px = x + 29;
    const py = y + 54;
    const pw = 96;
    const ph = 87;
    const lcd = this.add.graphics().fillStyle(0xbab6a3, 1).fillRect(px, py, pw, ph);
    // Rayitas de señal y batería, dibujadas con rectángulos (pixel art).
    const iconos = this.add.graphics().fillStyle(0x1b1b14, 1);
    [3, 5, 7].forEach((alto, k) => iconos.fillRect(px + pw - 28 + k * 3, py + 9 - alto, 2, alto));
    iconos.lineStyle(1, 0x1b1b14, 1).strokeRect(px + pw - 17, py + 3, 12, 6).fillRect(px + pw - 5, py + 5, 1, 2);
    iconos.fillRect(px + pw - 15, py + 5, 8, 2);
    // Foto de perfil de Soto (su carita) en un marquito, y su nombre al lado.
    const marco = this.add.graphics();
    marco.fillStyle(0x8fb4a8, 1).fillRect(px + 3, py + 11, 18, 18);
    marco.lineStyle(1, 0x1b1b14, 1).strokeRect(px + 3, py + 11, 18, 18);
    const cara = this.add.image(px + 4 - 2 * 0.8, py + 12, 'soto', 0).setOrigin(0).setScale(0.8).setCrop(2, 0, 20, 20);
    const linea = this.add.graphics().fillStyle(0x1b1b14, 1).fillRect(px + 3, py + 31, pw - 6, 1);
    caja.add([fondo, tel, lcd, iconos, marco, cara, linea]);

    // Los textos del celular son parte del juego: quedan siempre DENTRO de la pantallita.
    // (resolution 2 en vez de 3 les deja un pixelado muy leve.)
    const letra = (tx, ty, texto, tam, extra = {}) => {
      const o = this.add.text(tx, ty, texto, {
        fontFamily: 'Consolas, "Courier New", monospace',
        fontSize: `${tam}px`,
        fontStyle: 'bold',
        color: '#14140e',
        resolution: 2,
        ...extra,
      });
      caja.add(o);
      return o;
    };
    letra(px + 3, py + 2, '7:42', 6);
    letra(px + 3, py + ph - 9, 'Opciones', 6);
    letra(px + 25, py + 14, 'Soto', 9);
    const der = letra(px + pw - 3, py + ph - 9, 'Siguiente', 6).setOrigin(1, 0);
    const cuenta = letra(px + pw - 3, py + 22, '', 6).setOrigin(1, 0);
    const mensaje = letra(px + 3, py + 34, '', 8, { wordWrap: { width: pw - 6, useAdvancedWrap: true }, lineSpacing: 0 });
    this.dialogoCaja = caja;
    this.dialogoEsMensaje = true;
    this.celular = { texto: mensaje, der, cuenta };
    caja.y = 30;
    this.tweens.add({ targets: caja, y: 0, duration: 300, ease: 'Sine.easeOut' });
  }

  // Teclas de ayuda del modo ?prueba.
  atenderTeclasPrueba() {
    const t = this.teclasPrueba;
    const sitios = {
      ONE: [300, PLANTA_BAJA],
      TWO: [3000, PLANTA_BAJA],
      THREE: [700, SEGUNDO],
      FOUR: [1850, SEGUNDO],
      FIVE: [1100, TERCERO_IZQ],
      SIX: [4600, TERCERO_DER],
    };
    for (const [tecla, [x, piso]] of Object.entries(sitios)) {
      if (!Phaser.Input.Keyboard.JustDown(t[tecla])) continue;
      for (const j of this.jugadores) {
        j.rampa = null;
        j.escalando = false;
        j.sprite.body.allowGravity = true;
        j.sprite.setPosition(P(x), P(piso) - 60);
        j.sprite.setVelocity(0, 0);
      }
    }
    if (Phaser.Input.Keyboard.JustDown(t.SEVEN)) {
      // Abre la reja y lleva a los jugadores al pasillo para ver el final.
      this.abrirReja();
      this.jugadores.forEach((j, i) => j.sprite.setPosition(P(3700 + i * 300), P(PLANTA_BAJA) - 60));
    }
    if (Phaser.Input.Keyboard.JustDown(t.G)) {
      for (const j of this.jugadores) j.arma = 'espada';
      this.actualizarMarcadores();
    }
    if (Phaser.Input.Keyboard.JustDown(t.K)) {
      this.tieneTarjeta = true;
      this.setObjetivo('Baja a la planta baja y acércate al lector, a la izquierda de la reja');
    }
    if (Phaser.Input.Keyboard.JustDown(t.V)) {
      this.inmortal = !this.inmortal;
      this.mostrarMensaje(this.inmortal ? 'Inmortal: SÍ' : 'Inmortal: NO', '#ffcc66');
    }
  }

  // ---------------------------------------------------------------------------
  // EL FINAL DEL NIVEL: los dos cruzan la reja, caminan solos el uno hacia el otro, se dan
  // un beso (con corazones y serpentinas) y la pantalla se vuelve blanca.
  // ---------------------------------------------------------------------------
  iniciarFinal() {
    this.terminando = true;
    this.faseFinal = 'caminar';
    this.textoObjetivo.setVisible(false);
    this.pistaLector.setVisible(false);
    for (const j of this.jugadores) {
      this.terminarGolpe(j);
      j.rampa = null;
      j.escalando = false;
      j.sprite.body.allowGravity = true;
      j.sprite.setVelocity(0, 0);
    }
  }

  // Se llama en cada cuadro durante el final: si están lejos, caminan uno hacia el otro.
  actualizarFinal() {
    if (this.faseFinal !== 'caminar') return;
    const js = this.jugadores;
    if (js.length < 2) {
      // (modo de prueba con una sola persona: el beso sale donde está)
      this.empezarBeso(js[0].sprite.x, js[0].sprite.body.bottom);
      return;
    }
    const [a, b] = js[0].sprite.x <= js[1].sprite.x ? [js[0], js[1]] : [js[1], js[0]];
    if (b.sprite.x - a.sprite.x > 22) {
      for (const [j, dir] of [[a, 1], [b, -1]]) {
        j.mirando = dir > 0;
        j.sprite.setVelocityX(dir * 70);
        j.sprite.anims.play(j.animacion, true);
        j.sprite.setFlipX(j.mirando);
      }
      return;
    }
    for (const j of js) {
      j.sprite.setVelocityX(0);
      j.sprite.anims.stop();
    }
    this.empezarBeso((a.sprite.x + b.sprite.x) / 2, Math.max(a.sprite.body.bottom, b.sprite.body.bottom));
  }

  empezarBeso(x, y) {
    sonar('beso');
    this.faseFinal = 'beso';
    for (const j of this.jugadores) j.sprite.setVisible(false);
    const k = this.add.sprite(x, y, 'beso', 0).setOrigin(0.5, 1).setScale(5 / 3).setDepth(5);
    const orden = [0, 1, 0, 1, 2, 3, 2, 3, 2, 3, 4, 4, 4, 4];
    let n = 0;
    this.time.addEvent({
      delay: 300,
      repeat: orden.length - 1,
      callback: () => {
        k.setFrame(orden[n]);
        if (n === 4) this.lanzarSerpentinas();
        if (n === orden.length - 1) this.time.delayedCall(900, () => this.pantallaBlanca());
        n++;
      },
    });
  }

  // Serpentinas chiquitas de colores que caen por toda la pantalla.
  lanzarSerpentinas() {
    sonar('victoria');
    const colores = [0xff5577, 0xffd54a, 0x55ccff, 0x77dd77, 0xff9944, 0xcc77ff];
    const vista = { x: this.cameras.main.scrollX, y: this.cameras.main.scrollY };
    for (let i = 0; i < 60; i++) {
      const c = this.add
        .rectangle(
          vista.x + Phaser.Math.Between(0, ANCHO),
          vista.y - Phaser.Math.Between(0, 60),
          Phaser.Math.Between(1, 2),
          Phaser.Math.Between(4, 8),
          Phaser.Utils.Array.GetRandom(colores)
        )
        .setDepth(6)
        .setAngle(Phaser.Math.Between(0, 180));
      this.tweens.add({
        targets: c,
        y: vista.y + ALTO + 10,
        x: c.x + Phaser.Math.Between(-30, 30),
        angle: c.angle + Phaser.Math.Between(-360, 360),
        duration: Phaser.Math.Between(1800, 3200),
        delay: Phaser.Math.Between(0, 900),
        onComplete: () => c.destroy(),
      });
    }
  }

  // Todo se vuelve blanco y aparece el cartel del final del nivel.
  pantallaBlanca() {
    const blanco = this.add.rectangle(0, 0, ANCHO, ALTO, 0xffffff).setOrigin(0).setScrollFactor(0).setDepth(30).setAlpha(0);
    this.tweens.add({
      targets: blanco,
      alpha: 1,
      duration: 1500,
      onComplete: () => {
        this.add
          .text(ANCHO / 2, ALTO / 2, '¡Nivel 1 superado!', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#333333',
            align: 'center',
          })
          .setOrigin(0.5)
          .setScrollFactor(0)
          .setDepth(31);
        this.time.delayedCall(2500, () => this.escenaDeCharla(DIALOGO_NIVEL2, () => this.cartelNivel2(), 'campus'));
      },
    });
  }

  // Después de la charla sale este cartel y empieza el Nivel 2.
  cartelNivel2() {
    sonar('aviso');
    this.add.rectangle(0, 0, ANCHO, ALTO, 0x000000).setOrigin(0).setScrollFactor(0).setDepth(32);
    this.add
      .text(ANCHO / 2, ALTO / 2, 'Nivel 2: las alcantarillas', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#ffffff',
        align: 'center',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(33);
    this.time.delayedCall(2000, () => this.scene.start('Nivel2', { vidas: this.vidas }));
  }

  // Muestra un mensaje en la pantallita (reemplaza al anterior, como un SMS de Nokia).
  mostrarSms(texto) {
    sonar('sms');
    const c = this.celular;
    c.texto.setText('');
    c.cuenta.setText(`${this.dialogoPos + 1}/${this.dialogoLineas.length}`);
    c.der.setText(this.dialogoPos === this.dialogoLineas.length - 1 ? 'Salir' : 'Siguiente');
    // "Escribiendo": el texto aparece letra por letra.
    let n = 0;
    if (this.smsTimer) this.smsTimer.remove();
    this.smsTimer = this.time.addEvent({
      delay: 28,
      repeat: texto.length - 1,
      callback: () => c.texto.setText(texto.slice(0, ++n)),
    });
    this.dialogoDesde = this.time.now + 350;
  }

  mostrarLineaDialogo() {
    if (this.dialogoEsMensaje) {
      this.mostrarSms(this.dialogoLineas[this.dialogoPos][1]);
      return;
    }
    const [quien, texto] = this.dialogoLineas[this.dialogoPos];
    sonar('voz');
    if (this.enfocar) this.enfocar(quien);
    const colores = { Soto: '#7fd1ff', Camilo: '#ffd54a', Mariana: '#ff8a8a' };
    this.dialogoNombre
      .setText((this.dialogoEsMensaje ? '[Mensaje] ' : '') + quien)
      .setColor(colores[quien] || '#ffffff');
    this.dialogoTexto.setText(texto);
  }

  atenderDialogo() {
    if (this.time.now - this.dialogoDesde < 250) return; // evita saltarse la línea sin querer
    const pulsada = this.teclasAvanzar.some((k) => Phaser.Input.Keyboard.JustDown(k));
    if (!pulsada) return;
    this.dialogoDesde = this.time.now;
    this.dialogoPos++;
    if (this.dialogoPos < this.dialogoLineas.length) {
      this.mostrarLineaDialogo();
      return;
    }
    this.dialogoCaja.destroy();
    // Si se cierra antes de terminar de "escribir", se detiene la escritura.
    if (this.smsTimer) this.smsTimer.remove();
    this.enDialogo = false;
    this.physics.world.resume();
    for (const z of this.zombies.getChildren()) z.anims.resume();
    if (this.dialogoFin) this.dialogoFin();
  }

  // Cuando un jugador llega hasta Soto: escena de la maleta.
  revisarSoto() {
    if (this.sotoHablo) return;
    const cerca = this.jugadores.some(
      (j) => Math.abs(j.sprite.x - this.soto.x) < 48 && Math.abs(j.sprite.body.bottom - this.soto.y) < 30
    );
    if (!cerca) return;
    this.sotoHablo = true;
    this.soto.setFrame(0);
    this.iniciarDialogo(DIALOGO_SOTO, () => this.sacarArmas());
  }

  // Termina la charla: Soto abre la maleta, los dos reciben la espada y suena la alarma.
  sacarArmas() {
    this.soto.setFrame(6); // pulgar arriba
    sonar('recoger');
    this.time.delayedCall(1800, () => this.soto && this.soto.active && this.soto.setFrame(2));
    for (const j of this.jugadores) j.arma = 'espada';
    this.setObjetivo('Bajen por la escalera de mano, suban por las escaleras grandes y venzan a Marlon (B-301, a la derecha)');
    this.actualizarMarcadores();
    this.mostrarMensaje('¡Recibieron una espada cada uno!\n(pega 3 veces más fuerte que el puño)', '#7fd1ff');
    // La alarma: destellos rojos y más zombis en el segundo piso.
    this.time.delayedCall(2500, () => {
      sonar('alarma');
      for (let i = 0; i < 3; i++) this.time.delayedCall(i * 500, () => this.cameras.main.flash(300, 255, 0, 0));
      this.cameras.main.shake(600, 0.004);
      this.mostrarMensaje('¡Sonó una alarma!\n¡Están saliendo zombis en el segundo piso!', '#ff6666');
      [[1500, 'zombi'], [2700, 'zombi_cajero'], [3600, 'zombi_triangulo']].forEach(([x, v], i) =>
        this.time.delayedCall(1200 + i * 1500, () => this.aparecerZombi(SEGUNDO, x, v))
      );
      [[900, 'zombi_rosa'], [4600, 'zombi_calvo']].forEach(([x, v], i) =>
        this.time.delayedCall(9000 + i * 2000, () => this.aparecerZombi(SEGUNDO, x, v))
      );
    });
  }

  // Un zombi que sale (con un fundido) y va directo a atacar.
  aparecerZombi(piso, x, variante) {
    if (this.muerto) return;
    const z = this.crearZombie(piso, x - 400, x + 400, variante);
    z.setPosition(P(x), P(piso) - 50);
    z.setAlpha(0);
    this.tweens.add({ targets: z, alpha: 1, duration: 400 });
    return z;
  }

  // ---------------------------------------------------------------------------
  // Crea un jugador. Cada uno tiene su PROPIO estado (si está en una escalera,
  // si lo acaban de golpear...) y sus propias teclas.
  // ---------------------------------------------------------------------------
  crearJugador(nombre, x, teclas) {
    // Dibujo de 32x32, pero la "caja de choque" (hitbox) es más pequeña y ajustada
    // al cuerpo: 12 de ancho x 29 de alto, centrada en el dibujo.
    const sprite = this.physics.add.sprite(x, P(PLANTA_BAJA) - 42, nombre, 0);
    sprite.setScale(TAMANO_PERSONAJE);
    sprite.body.setSize(9, 29).setOffset(11.5, 2);
    sprite.setCollideWorldBounds(true);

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
      rampa: null,           // la escalera diagonal que está usando (o null)
      rampaIgnorada: null,   // escalera que acaba de soltar (no se agarra de nuevo ya)
      ignorarHasta: 0,
      ultimaSuelta: -1000,   // cuándo soltó la última escalera
      sinSaltarArriba: false,
      golpeado: false,       // true = sin control por un momento (empujón)
      invulnerable: false,   // true = acaba de recibir daño
      salud: SALUD_JUGADOR,  // su barra de vida
      arma: 'puno',          // el arma que tiene en la mano
      atacando: false,       // true = está dando un golpe
      golpeId: 0,            // número del golpe en curso (para no mezclar golpes seguidos)
      proximoGolpe: 0,       // cuándo puede volver a golpear
    };

    // El dibujo de ATAQUE se pone por encima del normal mientras golpea. Su "origen" es
    // el centro de los pies (columna 16, fila 29 del cuadro de 48x32).
    jugador.imagenAtaque = this.add
      .image(0, 0, `${nombre}_ataque`, 0)
      .setOrigin(16 / 48, 30 / 32)
      .setScale(TAMANO_PERSONAJE)
      .setVisible(false);

    // Los pisos lo detienen, EXCEPTO mientras sube por una escalera diagonal
    // (así puede atravesar el piso de arriba por donde pasa la escalera).
    this.physics.add.collider(sprite, this.plataformas, null, () => !jugador.rampa);

    this.physics.add.overlap(sprite, this.zombies, (s, zombie) =>
      this.tocarZombie(jugador, zombie)
    );
    this.physics.add.overlap(sprite, this.tarjetas, (s, t) => this.recogerTarjeta(t));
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

    // Escalera: dos barras laterales y un peldaño en el medio.
    g.clear();
    g.fillStyle(0xb5772b).fillRect(3, 0, 2, 16).fillRect(11, 0, 2, 16);
    g.fillRect(3, 3, 10, 2).fillRect(3, 11, 10, 2);
    g.generateTexture('escalera', BLOQUE, BLOQUE);

    // Meta: bloque dorado.
    g.clear();
    g.fillStyle(0xffd700).fillRect(0, 0, 16, 32);
    g.generateTexture('meta', 16, 32);

    // Tarjeta de acceso: 12x8, blanca con franja azul y chip dorado.
    g.clear();
    g.fillStyle(0xffffff).fillRect(0, 0, 12, 8);
    g.fillStyle(0x2255aa).fillRect(0, 5, 12, 2);
    g.fillStyle(0xffd700).fillRect(2, 1, 3, 3);
    g.lineStyle(1, 0x222222).strokeRect(0, 0, 12, 8);
    g.generateTexture('tarjeta', 12, 8);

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
    // Pisos INVISIBLES: tablas finas puestas justo donde la imagen muestra el piso.
    for (const [x0, x1, y] of PISOS) {
      const ancho = P(x1 - x0);
      this.plataformas
        .create(P(x0) + ancho / 2, P(y) + 6, 'bloque')
        .setDisplaySize(ancho, 12)
        .setVisible(false)
        .refreshBody();
    }

    // La reja: es una imagen aparte que se ve por delante del pasillo. Una "máscara" la
    // recorta por arriba para que, al subir, parezca que se enrolla dentro de su caja.
    // Detrás de la reja ya está dibujado el pasillo (patio, cartel, máquina) en el mapa:
    // la imagen de la reja son SOLO los barrotes, y al subir dejan ver lo que hay detrás.
    this.reja = this.add.image(P(REJA.x), P(REJA.y), 'reja').setOrigin(0).setScale(ESC_TEXTURA).setDepth(-8);
    const mascara = this.make.graphics({ x: 0, y: 0, add: false });
    mascara.fillStyle(0xffffff).fillRect(P(REJA.x), P(REJA.y), P(REJA.ancho), P(REJA.alto) + 2);
    this.reja.setMask(mascara.createGeometryMask());
    // (La reja cerrada está "hacia el fondo": se puede caminar por delante de ella.)

    // La escalera de mano: bloques de escalera (se trepan con ↑) desde el segundo piso hasta
    // el balcón de Soto. El piso del balcón tiene un hueco justo ahí.
    this.escaleraPx(ESCALERA_MANO.x, TERCERO_IZQ - 6, SEGUNDO);

    // Paredes invisibles (12 px de grosor): la pared queda hacia la derecha de x, o
    // hacia la izquierda si el dato 'izq' está puesto.
    for (const [x, desde, hasta, lado] of PAREDES) {
      this.plataformas
        .create(lado === 'izq' ? P(x) - 6 : P(x) + 6, P((desde + hasta) / 2), 'bloque')
        .setDisplaySize(12, P(hasta - desde))
        .setVisible(false)
        .refreshBody();
    }

    // Escaleras diagonales: se guardan con su pendiente para calcular la altura
    // exacta de la escalera en cada posición x.
    this.rampas = RAMPAS.map((r) => {
      const rampa = { x0: P(r.x0), y0: P(r.y0), x1: P(r.x1), y1: P(r.y1), bajaCaminando: r.bajaCaminando };
      rampa.pendiente = (rampa.y1 - rampa.y0) / (rampa.x1 - rampa.x0);
      rampa.signoSubida = Math.sign(rampa.x1 - rampa.x0); // +1: se sube yendo a la derecha
      rampa.minX = Math.min(rampa.x0, rampa.x1);
      rampa.maxX = Math.max(rampa.x0, rampa.x1);
      return rampa;
    });

    // Flechitas que parpadean donde se puede cruzar el pilar (ver PASOS).
    for (const p of PASOS) {
      const f = this.add
        .text(P(p.x), P(p.y) - 62, p.tecla === 'arriba' ? '▲' : '▼', {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#ffd700',
        })
        .setOrigin(0.5)
        .setDepth(4);
      this.tweens.add({ targets: f, alpha: 0.2, duration: 600, yoyo: true, repeat: -1 });
    }

    // Con ?debug en la dirección se dibujan los pisos (verde) y escaleras (rojo).
    if (new URLSearchParams(window.location.search).has('debug')) {
      const g = this.add.graphics().setDepth(5);
      g.lineStyle(1, 0x00ff00);
      for (const [x0, x1, y] of PISOS) g.lineBetween(P(x0), P(y), P(x1), P(y));
      g.lineStyle(1, 0xff0000);
      for (const r of this.rampas) g.lineBetween(r.x0, r.y0, r.x1, r.y1);
      g.lineStyle(1, 0x00aaff);
      for (const [x, desde, hasta] of PAREDES) g.lineBetween(P(x), P(desde), P(x), P(hasta));
      // (las líneas azules son las paredes invisibles)
    }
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

  // Una escalera vertical puesta en píxeles de la imagen: del piso de arriba (yArriba) al de
  // abajo (yAbajo), con un bloque cada 16 px del mundo.
  escaleraPx(xImg, yArriba, yAbajo) {
    for (let y = P(yArriba) + BLOQUE / 2; y < P(yAbajo); y += BLOQUE) {
      this.escaleras.create(P(xImg), y, 'escalera').setVisible(false);
    }
  }

  escalera(columna, filaArriba, filaAbajo) {
    for (let f = filaArriba; f <= filaAbajo; f++) {
      this.escaleras.create(columna * BLOQUE + BLOQUE / 2, f * BLOQUE + BLOQUE / 2, 'escalera');
    }
  }

  // Guarda hasta dónde llega el piso donde está el enemigo (para que al perseguir no se caiga).
  limitesDePiso(e, piso, x) {
    const f = PISOS.find(([x0, x1, y]) => y === piso && x >= x0 && x <= x1) || [0, IMAGEN_ANCHO];
    e.pisoMin = P(f[0]) + 8;
    e.pisoMax = P(f[1]) - 8;
  }

  // El jugador más cercano que el enemigo puede ver: en su mismo piso y a la vista.
  objetivoDe(e) {
    let mejor = null;
    let distancia = ALCANCE_VISTA;
    for (const j of this.jugadores) {
      const s = j.sprite;
      if (!s.visible && !j.atacando) continue;
      if (j.pasando || Math.abs(s.body.bottom - e.body.bottom) > 70) continue;
      const d = Math.abs(s.x - e.x);
      if (d < distancia) {
        distancia = d;
        mejor = s;
      }
    }
    return mejor;
  }

  // Cuando un jugador cruza la línea de una oleada, aparecen zombis (con un fundido).
  revisarOleadas() {
    for (const o of this.oleadas) {
      if (o.hecha) continue;
      const llego = this.jugadores.some(
        (j) => Math.abs(j.sprite.body.bottom - P(o.piso)) < 30 && j.sprite.x > P(o.x) - 10 && j.sprite.x < P(o.x) + 60
      );
      if (!llego) continue;
      o.hecha = true;
      for (const [x, variante] of o.zombis) {
        this.aparecerZombi(o.piso, x, variante);
      }
    }
  }

  // Los tres números están medidos sobre la imagen: altura del piso y límites de su ronda.
  // `variante` es el dibujo: 'zombi' (el del cono), 'zombi_chica' o 'zombi_balde'.
  // Los tres tienen los mismos 7 cuadros; solo cambia en qué fila del dibujo están los pies.
  crearZombie(piso, desde, hasta, variante = 'zombi') {
    // Todos miden lo mismo en el mundo (ALTO_ZOMBI), sea cual sea su dibujo.
    const m = talla(variante);
    const escala = ALTO_ZOMBI / m.alto;
    const y = P(piso) - (m.pies - m.cuadro / 2) * escala - 2;
    const z = this.zombies.create(P((desde + hasta) / 2), y, variante, 0);
    z.setScale(escala);
    // Caja de choque (en px del dibujo): el cuerpo sin los brazos, con los pies en el piso.
    const ancho = 21 / escala;
    z.body.setSize(ancho, m.alto - 1).setOffset(m.centro - ancho / 2, m.pies - (m.alto - 1));
    z.cuadrosDerrota = [6]; // al vencerlo se queda en el cuadro de golpe (con sangre)
    z.cuadroAtaque = 5;     // brazos extendidos
    z.cuadroHerido = 6;     // el cuadro con sangre cuando lo golpean
    z.salud = z.saludMax = SALUD_ZOMBI;
    z.danoAlJugador = DANO_ZOMBI;
    z.animCaminar = variante + '-caminar';
    z.minX = P(desde);
    z.maxX = P(hasta);
    this.limitesDePiso(z, piso, (desde + hasta) / 2);
    z.dir = -1;
    z.muriendo = false;
    z.anims.play(z.animCaminar);
    return z;
  }

  // Marlon, el jefe del Nivel 1. Es un "zombi" más grande y más lento. Por ahora solo
  // patrulla y hace daño al tocarlo; todavía no se le puede vencer (falta el combate).
  crearMarlon(piso, desde, hasta) {
    const m = this.zombies.create(P((desde + hasta) / 2), P(piso) - 60, 'marlon', 0);
    m.setScale(ESCALA_MARLON);
    m.body.setSize(9, 34).setOffset(13.5, 1); // el cuerpo; los pies en la fila 34 del dibujo
    m.cuadrosDerrota = [6]; // al vencerlo se queda en el cuadro de golpe
    m.cuadroAtaque = 5;     // ataque con la regla
    m.salud = m.saludMax = SALUD_MARLON;
    m.danoAlJugador = DANO_MARLON;
    m.animCaminar = 'marlon-caminar';
    m.minX = P(desde);
    m.maxX = P(hasta);
    this.limitesDePiso(m, piso, (desde + hasta) / 2);
    m.dir = -1;
    m.velocidad = 30;
    m.esJefe = true;
    m.muriendo = false;
    m.anims.play('marlon-caminar');
    return m;
  }

  actualizarMarcadores() {
    this.textoVidas.setText('Vidas: ' + '♥'.repeat(Math.max(this.vidas, 0)));
    this.textoZombies.setText('Zombies: ' + this.zombiesEliminados);
    // Nombre y arma de cada jugador.
    for (const j of this.jugadores) {
      if (j.textoNombre) {
        j.textoNombre.setText((j.nombre === 'camilo' ? 'Camilo' : 'Mariana') + ' · ' + ARMAS[j.arma].nombre);
      }
    }
    // Barras de vida de los jugadores.
    const g = this.hudBarras;
    g.clear();
    this.jugadores.forEach((j, i) => {
      const x = ANCHO - 98;
      const y = 7 + i * 14;
      const parte = Phaser.Math.Clamp(j.salud / SALUD_JUGADOR, 0, 1);
      g.fillStyle(0x000000, 0.7).fillRect(x - 1, y - 1, 92, 8);
      g.fillStyle(parte > 0.35 ? 0x44cc44 : 0xdd3333).fillRect(x, y, Math.round(90 * parte), 6);
    });
  }

  // Mensaje grande y corto arriba de la pantalla; se desvanece solo. Si ya hay otro, el nuevo
  // sale DEBAJO, y siempre por debajo del cuadro del objetivo, para que no se monten.
  mostrarMensaje(texto, color = '#ffd700') {
    this.mensajes = (this.mensajes || []).filter((m) => m.active);
    const objetivo = this.textoObjetivo;
    const arriba = objetivo && objetivo.visible ? objetivo.y + objetivo.height + 4 : 46;
    const y = Math.max(arriba, ...this.mensajes.map((m) => m.y + m.height + 3));
    const t = this.add
      .text(ANCHO / 2, y, texto, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color,
        backgroundColor: '#000000aa',
        padding: { x: 6, y: 3 },
        align: 'center',
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(10);
    this.mensajes.push(t);
    sonar('aviso', 300);
    this.tweens.add({ targets: t, alpha: 0, delay: 3500, duration: 800, onComplete: () => t.destroy() });
    return t;
  }

  // Marlon cae y suelta la tarjeta de acceso (una tarjeta chiquita que brilla).
  soltarTarjeta(x, y) {
    const t = this.tarjetas.create(x, y - 20, 'tarjeta');
    t.setBounce(0.35).setDepth(4);
    sonar('aviso');
    t.setVelocity(Phaser.Math.Between(-40, 40), -160);
    this.tweens.add({ targets: t, scale: 1.3, duration: 500, yoyo: true, repeat: -1 });
    this.mostrarMensaje('¡Marlon soltó la tarjeta de acceso!\nRecójanla.', '#7fd1ff');
  }

  recogerTarjeta(t) {
    if (this.tieneTarjeta) return;
    sonar('recoger');
    this.tieneTarjeta = true;
    t.destroy();
    this.setObjetivo('Baja a la planta baja y acércate al lector, a la izquierda de la reja');
    this.mostrarMensaje('¡Tienen la tarjeta de acceso!\nBajen a la reja y úsenla.', '#66ff88');
    this.actualizarMarcadores();
  }

  // El texto de arriba a la izquierda que dice qué hay que hacer ahora.
  setObjetivo(texto) {
    this.textoObjetivo.setText('Objetivo: ' + texto);
  }

  // Con la tarjeta, basta con ACERCARSE al lector: se pasa sola y la reja se abre.
  usarTarjeta(j) {
    if (!this.tieneTarjeta || this.rejaAbierta) return false;
    const s = j.sprite;
    if (j.rampa || j.escalando || j.atacando || j.golpeado || !s.body.blocked.down) return false;
    if (Math.abs(s.x - P(LECTOR.x)) > 40 || Math.abs(s.body.bottom - P(PLANTA_BAJA)) > 12) return false;
    if (this.pasandoTarjeta) return false;
    this.pasandoTarjeta = true;
    j.pasando = true;
    s.setVelocity(0, 0);
    s.anims.stop();
    s.setTexture(j.nombre, 0);
    s.setFlipX(s.x > P(LECTOR.x) ? false : true);
    // La tarjetita sube a la altura del lector y suena el "bip": el LED se pone verde.
    const tarjeta = this.add.image(s.x, s.y - 20, 'tarjeta').setDepth(7);
    this.tweens.add({
      targets: tarjeta,
      x: P(LECTOR.x),
      y: P(LECTOR.y),
      duration: 500,
      onComplete: () => {
        tarjeta.destroy();
        this.ledLector.setFillStyle(0x33ff66).setAlpha(1);
        sonar('bip');
        this.tweens.killTweensOf(this.ledLector);
        this.time.delayedCall(400, () => {
          j.pasando = false;
          this.abrirReja();
        });
      },
    });
    return true;
  }

  // La reja sube enrollándose en su caja y se quita la pared invisible.
  abrirReja() {
    if (this.rejaAbierta) return;
    this.rejaAbierta = true;
    sonar('reja');
    this.setObjetivo('Crucen los dos la reja y entren al pasillo');
    this.cameras.main.shake(400, 0.003);
    this.tweens.add({
      targets: this.reja,
      y: P(REJA.y) - P(REJA.alto),
      duration: 2500,
      ease: 'Sine.easeInOut',
    });
    this.mostrarMensaje('¡Se abrió la reja!\n¡Entren al pasillo los dos!');
  }

  // Se llama cuando un jugador y un zombie se tocan.
  tocarZombie(jugador, zombie) {
    if (this.muerto || this.terminando) return;
    const sprite = jugador.sprite;

    const leCayoEncima =
      sprite.body.velocity.y > 0 && sprite.body.bottom - zombie.body.top < 14;

    if (leCayoEncima) {
      // Saltarle encima solo le hace un poquito de daño (y rebotas). A Marlon, nada.
      if (!zombie.esJefe) this.herirEnemigo(zombie, DANO_PISOTON, sprite.x < zombie.x ? 1 : -1);
      sprite.setVelocityY(-220);
      sonar('golpe');
      return;
    }

    if (jugador.invulnerable || this.inmortal) return;

    this.atacarEnemigo(zombie);
    sonar('dano');
    // El golpe baja la barra de ESTE jugador. Si se vacía, el equipo pierde una vida.
    jugador.salud = Math.max(0, jugador.salud - (zombie.danoAlJugador || DANO_ZOMBI));
    this.actualizarMarcadores();
    if (jugador.salud <= 0) {
      this.perderVida(jugador);
      return;
    }

    this.terminarGolpe(jugador); // si estaba golpeando, se interrumpe
    const direccion = sprite.x < zombie.x ? -1 : 1;
    jugador.escalando = false;
    jugador.rampa = null;
    sprite.body.allowGravity = true;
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

  // Un enemigo golpea (Marlon con la regla, el zombi con los brazos): se detiene medio
  // segundo mostrando su cuadro de ATAQUE.
  atacarEnemigo(enemigo) {
    if (enemigo.atacando || enemigo.muriendo) return;
    enemigo.atacando = true;
    enemigo.anims.stop();
    enemigo.setFrame(enemigo.cuadroAtaque);
    enemigo.setVelocityX(0);
    this.time.delayedCall(500, () => {
      if (!enemigo.active || enemigo.muriendo) return;
      enemigo.atacando = false;
      enemigo.anims.play(enemigo.animCaminar);
    });
  }

  // Un zombi derrotado: se queda quieto, muestra el cuadro de GOLPE (con sangre) y luego el
  // de ATURDIDO, y se desvanece. (Más adelante esto lo harán los puños, espadas y armas.)
  derrotarZombie(zombie) {
    if (zombie.muriendo) return;
    zombie.muriendo = true;
    zombie.anims.stop();
    zombie.setVelocity(0, 0);
    zombie.body.enable = false; // ya no hace daño ni se puede volver a golpear
    this.zombiesEliminados++;
    sonar(zombie.esJefe ? 'jefeMuere' : zombie.texture.key.startsWith('rata') ? 'ratonMuere' : 'zombiMuere');
    this.actualizarMarcadores();
    if (zombie.esJefe) {
      this.soltarTarjeta(zombie.x, zombie.y);
      this.setObjetivo('Recoge la tarjeta de acceso');
    }
    // Cada enemigo trae sus cuadros: el zombi usa golpe (4) y aturdido (5); Marlon, el 6.
    const [golpe, aturdido] = zombie.cuadrosDerrota || [4, 5];
    zombie.setFrame(golpe);
    if (aturdido !== undefined) {
      this.time.delayedCall(250, () => zombie.active && zombie.setFrame(aturdido));
    }
    this.tweens.add({
      targets: zombie,
      alpha: 0,
      delay: 600,
      duration: 500,
      onComplete: () => zombie.destroy(),
    });
  }

  // Se le acabó la barra a un jugador: el equipo pierde UNA vida y el nivel vuelve a empezar.
  // Si ya no quedan vidas, se pierde el juego y todo vuelve a empezar con las 3 vidas.
  perderVida(culpable) {
    if (this.muerto) return;
    this.muerto = true;
    this.vidas--;
    sonar('caida');
    this.actualizarMarcadores();
    for (const j of this.jugadores) {
      this.terminarGolpe(j);
      j.sprite.body.allowGravity = true;
      j.sprite.setVelocity(0, -200);
      j.sprite.setTint(0xff0000);
    }
    const quedan = this.vidas;
    const mensaje =
      quedan > 0
        ? `${culpable.nombre === 'camilo' ? 'Camilo' : 'Mariana'} cayó...\nQuedan ${quedan} vida${quedan === 1 ? '' : 's'}`
        : 'Los infectaron...';
    this.add
      .text(ANCHO / 2, ALTO / 2 - 20, mensaje, {
        fontFamily: 'monospace',
        fontSize: quedan > 0 ? '16px' : '24px',
        color: '#ff4444',
        align: 'center',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(10);
    this.time.delayedCall(2000, () => this.scene.restart({ vidas: quedan > 0 ? quedan : 3, reinicio: quedan > 0 }));
  }

  // --- Combate cuerpo a cuerpo ---------------------------------------------------------
  // Empieza un golpe: muestra el dibujo de ataque y, a los `impacto` ms, daña a los
  // enemigos que estén delante.
  golpear(j) {
    const arma = ARMAS[j.arma];
    if (j.atacando || j.escalando || j.rampa || j.golpeado || this.time.now < j.proximoGolpe) return;
    j.atacando = true;
    const id = ++j.golpeId;
    j.proximoGolpe = this.time.now + arma.duracion + arma.espera;
    sonar(j.arma === 'espada' ? 'espada' : 'punio');
    j.sprite.anims.stop();
    j.sprite.setVisible(false);
    j.imagenAtaque.setFrame(arma.cuadro).setVisible(true);
    this.colocarImagenAtaque(j);

    this.time.delayedCall(arma.impacto, () => {
      if (!j.atacando || j.golpeId !== id) return;
      const cuerpo = j.sprite.body;
      const dir = j.mirando ? 1 : -1;
      // La zona del golpe: un rectángulo delante del jugador, del alto de su cuerpo.
      const alcance = arma.alcance * (TAMANO_PERSONAJE / 2); // brazos más largos, más alcance
      const x0 = dir > 0 ? cuerpo.center.x : cuerpo.center.x - cuerpo.halfWidth - alcance;
      const zona = new Phaser.Geom.Rectangle(x0, cuerpo.y, cuerpo.halfWidth + alcance, cuerpo.height);
      for (const z of this.zombies.getChildren()) {
        if (z.muriendo || !z.body.enable) continue;
        const caja = new Phaser.Geom.Rectangle(z.body.x, z.body.y, z.body.width, z.body.height);
        if (Phaser.Geom.Intersects.RectangleToRectangle(zona, caja)) {
          this.herirEnemigo(z, arma.dano, dir);
        }
      }
    });
    this.time.delayedCall(arma.duracion, () => {
      if (j.golpeId === id) this.terminarGolpe(j);
    });
  }

  // Pone el dibujo de ataque justo donde está el jugador (mirando hacia donde mira él).
  colocarImagenAtaque(j) {
    const c = j.sprite.body;
    j.imagenAtaque.setPosition(Math.round(c.center.x), Math.round(c.bottom));
    j.imagenAtaque.setFlipX(!j.mirando); // el dibujo mira a la DERECHA
    j.imagenAtaque.setAlpha(j.sprite.alpha);
  }

  terminarGolpe(j) {
    if (!j.atacando) return;
    j.atacando = false;
    j.imagenAtaque.setVisible(false);
    j.sprite.setVisible(true);
  }

  // Un golpe llega a un enemigo: le baja la vida, lo empuja y muestra su dibujo de herido.
  // Marlon todavía no recibe daño (los puños no le hacen nada; falta la maleta).
  herirEnemigo(z, dano, dir) {
    if (z.esJefe && dano < 2) dano = 0; // los puños no le hacen nada, la espada sí
    z.salud -= dano;
    if (z.salud > 0) {
      sonar('golpe');
      sonar(z.texture.key.startsWith('rata') ? 'ratonMuere' : 'quejido', 120);
    }
    if (z.salud <= 0) {
      this.derrotarZombie(z);
      return;
    }
    if (z.esJefe) {
      z.setTintFill(0xffffff); // destello blanco: "no te hace nada"
      this.time.delayedCall(80, () => z.active && z.clearTint());
      return;
    }
    z.atacando = false;
    z.anims.stop();
    z.setFrame(z.cuadroHerido);
    z.setVelocityX(dir * 110);
    z.golpeadoHasta = this.time.now + 250;
    this.time.delayedCall(250, () => {
      if (z.active && !z.muriendo) z.anims.play(z.animCaminar);
    });
  }

  // Los "pasos" (ver PASOS): se pulsa ↑ o ↓ parado en el sitio justo y el personaje se
  // desvanece, aparece en el otro piso y vuelve a verse. Devuelve true si empezó uno.
  pasarPaso(j) {
    const sprite = j.sprite;
    if (j.rampa || j.escalando || j.atacando || j.golpeado || !sprite.body.blocked.down) return false;
    for (const p of PASOS) {
      if (!j.teclas[p.tecla].isDown) continue;
      if (Math.abs(sprite.x - P(p.x)) > 14 || Math.abs(sprite.body.bottom - P(p.y)) > 6) continue;
      j.pasando = true;
      sonar('desvanecer');
      sprite.setVelocity(0, 0);
      sprite.anims.stop();
      sprite.setTexture(j.nombre, 0);
      this.tweens.add({
        targets: sprite,
        alpha: 0,
        duration: 200,
        onComplete: () => {
          sprite.setPosition(P(p.haciaX), P(p.haciaY) - 30);
          sprite.setVelocity(0, 0);
          j.sinSaltarArriba = true;
          this.tweens.add({
            targets: sprite,
            alpha: 1,
            duration: 200,
            onComplete: () => (j.pasando = false),
          });
        },
      });
      return true;
    }
    return false;
  }

  // La cámara persigue suavemente el punto medio entre los jugadores, sin salirse del mapa.
  seguirCamara(suavidad = 0.1) {
    const c = this.cameras.main;
    const x = Phaser.Math.Clamp(this.puntoCamara.x - ANCHO / 2, 0, this.mundoAncho - ANCHO);
    const y = Phaser.Math.Clamp(this.puntoCamara.y - ALTO / 2, 0, this.mundoAlto - ALTO);
    c.setScroll(c.scrollX + (x - c.scrollX) * suavidad, c.scrollY + (y - c.scrollY) * suavidad);
  }

  // update() corre ~60 veces por segundo.
  update() {
    this.seguirCamara();
    if (this.enDialogo) {
      this.atenderDialogo();
      return;
    }
    // La cámara apunta al punto medio entre los dos jugadores.
    const cuerpos = this.jugadores.map((j) => j.sprite);
    this.puntoCamara.setPosition(
      cuerpos.reduce((t, c) => t + c.x, 0) / cuerpos.length,
      cuerpos.reduce((t, c) => t + c.y, 0) / cuerpos.length
    );
    if (PRUEBA) this.atenderTeclasPrueba();

    // Los zombies caminan entre sus dos límites.
    this.zombies.getChildren().forEach((z) => {
      if (z.muriendo) return;
      if (z.golpeadoHasta && this.time.now < z.golpeadoHasta) return; // sigue el empujón
      if (z.atacando) {
        z.setVelocityX(0);
        return;
      }
      const objetivo = this.objetivoDe(z);
      if (objetivo) {
        // Persigue al jugador (sin salirse de su piso).
        const hacia = objetivo.x < z.x ? -1 : 1;
        z.dir = hacia;
        const alBorde = (hacia < 0 && z.x <= z.pisoMin) || (hacia > 0 && z.x >= z.pisoMax);
        const cerca = Math.abs(objetivo.x - z.x) < 10;
        z.setVelocityX(alBorde || cerca ? 0 : hacia * Math.max(VELOCIDAD_PERSECUCION * (z.esJefe ? 0.8 : 1), z.velocidad || 0));
      } else {
        if (z.x <= z.minX) z.dir = 1;
        else if (z.x >= z.maxX) z.dir = -1;
        z.setVelocityX(z.dir * (z.velocidad || 40));
      }
      z.setFlipX(z.dir > 0); // el dibujo mira a la izquierda: se voltea al ir a la derecha
    });

    // Barra de vida sobre cada enemigo herido (la de Marlon se ve siempre).
    const barra = this.barrasEnemigos;
    barra.clear();
    for (const z of this.zombies.getChildren()) {
      if (z.muriendo || !z.body.enable) continue;
      if (z.salud >= z.saludMax && !z.esJefe) continue;
      const ancho = z.esJefe ? 30 : 20;
      const x = Math.round(z.body.center.x - ancho / 2);
      const y = Math.round(z.body.top - (z.esJefe ? 14 : 8));
      barra.fillStyle(0x000000, 0.7).fillRect(x - 1, y - 1, ancho + 2, 5);
      barra.fillStyle(0xdd3333).fillRect(x, y, Math.round(ancho * Phaser.Math.Clamp(z.salud / z.saludMax, 0, 1)), 3);
    }

    if (this.terminando) {
      this.actualizarFinal();
      return;
    }
    if (this.muerto) return;
    this.revisarOleadas();
    this.revisarSoto();
    this.pistaLector.setVisible(
      this.tieneTarjeta &&
        !this.rejaAbierta &&
        this.jugadores.some((j) => Math.abs(j.sprite.x - P(LECTOR.x)) < 40 && j.sprite.body.bottom > P(PLANTA_BAJA - 40))
    );
    for (const j of this.jugadores) {
      if (j.pasando) continue; // está en pleno fundido de un paso (ver PASOS)
      if (Phaser.Input.Keyboard.JustDown(j.teclas.golpear)) this.golpear(j);
      if (this.pasarPaso(j) || this.usarTarjeta(j)) continue;
      if (MARIANA && j.nombre === 'camilo') this.seguirAMariana(j);
      else this.moverJugador(j);
    }

    // Salida: con la reja abierta, los DOS deben estar en el pasillo de la planta baja.
    if (this.rejaAbierta && !this.salio) {
      const adentro = this.jugadores.every(
        (j) =>
          j.sprite.x > P(SALIDA.desde) &&
          j.sprite.x < P(SALIDA.hasta) &&
          j.sprite.body.bottom > P(PLANTA_BAJA - 60)
      );
      if (adentro) {
        this.salio = true;
        this.iniciarFinal();
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Escaleras DIAGONALES. Phaser no sabe de pendientes, así que lo hacemos a mano:
  //  - Para agarrarse: estar en un extremo con los pies en el piso y pulsar
  //    ↑ (en el extremo de abajo) o ↓ (en el extremo de arriba). También se "engancha"
  //    si cae o salta sobre la escalera.
  //  - Ya en la escalera: sin gravedad, avanza siguiendo la línea. ←/→ lo mueven de
  //    lado a lado y ↑/↓ hacia arriba o abajo de la escalera. Salto = soltarse.
  //  - En los extremos se suelta solo y queda parado en el piso.
  // Devuelve true si el jugador está en una escalera en este cuadro.
  // ---------------------------------------------------------------------------
  manejarRampas(j, izquierda, derecha, arriba, abajo, saltar) {
    const sprite = j.sprite;
    const cuerpo = sprite.body;
    const ahora = this.time.now;
    const alturaPies = () => cuerpo.bottom;

    if (!j.rampa) {
      const x = sprite.x;
      for (const r of this.rampas) {
        if (r === j.rampaIgnorada && ahora < j.ignorarHasta) continue;
        if (x < r.minX - 12 || x > r.maxX + 12) continue;
        // (si está un poco fuera de los extremos, medimos la altura en el extremo)
        const yLinea = r.y0 + (Phaser.Math.Clamp(x, r.minX, r.maxX) - r.x0) * r.pendiente;
        const pies = alturaPies();
        // "En el suelo" incluye el instante justo después de soltar otra escalera
        // (así se pasa de una escalera a la siguiente sin saltar).
        const enSuelo = cuerpo.blocked.down || ahora - j.ultimaSuelta < 150;
        let entra = false;
        if (enSuelo && Math.abs(pies - yLinea) <= 6) {
          if (Math.abs(x - r.x0) <= 12 && arriba) entra = true; // extremo de abajo
          const haciaAbajo = r.signoSubida > 0 ? izquierda : derecha;
          if (Math.abs(x - r.x1) <= 14 && (abajo || (r.bajaCaminando && haciaAbajo))) entra = true; // extremo de arriba
        } else if (
          !enSuelo &&
          cuerpo.velocity.y > 30 &&
          pies >= yLinea - 4 &&
          pies <= yLinea + 12 &&
          // Solo si cae en la parte del MEDIO: cerca de los extremos cae sobre el piso
          // (si no, podría "colarse" por la escalera y atravesar las paredes).
          x > r.minX + 14 &&
          x < r.maxX - 14
        ) {
          entra = true; // cayó encima de la escalera
        }
        if (entra) {
          j.rampa = r;
          j.escalando = false;
          break;
        }
      }
      if (!j.rampa) return false;
    }

    const r = j.rampa;
    cuerpo.allowGravity = false;

    if (saltar) {
      j.rampa = null;
      j.rampaIgnorada = r;
      j.ignorarHasta = ahora + 250;
      cuerpo.allowGravity = true;
      const lado = derecha ? 1 : izquierda ? -1 : 0;
      if (lado) j.mirando = lado > 0;
      sprite.setVelocity(lado * 100, -300);
      sonar('salto');
      return false;
    }

    // Hacia dónde avanza en x: ←/→ manda; si no, ↑ sube y ↓ baja por la escalera.
    const horizontal = (derecha ? 1 : 0) - (izquierda ? 1 : 0);
    const vertical = (arriba ? 1 : 0) - (abajo ? 1 : 0);
    const dir = horizontal !== 0 ? horizontal : vertical * r.signoSubida;
    const vx = dir * 90;
    sprite.setVelocity(vx, vx * r.pendiente);

    // Corrección: mantiene los pies EXACTAMENTE sobre la línea de la escalera.
    const yLinea = r.y0 + (sprite.x - r.x0) * r.pendiente;
    sprite.y += yLinea - alturaPies();

    // ¿Llegó a un extremo? Entonces se suelta y queda parado sobre el piso.
    const sube = dir * r.signoSubida > 0;
    const finX = sube ? r.x1 : r.x0;
    if (dir !== 0 && (sprite.x - finX) * dir >= 0) {
      sprite.x = finX;
      sprite.y += (sube ? r.y1 : r.y0) - alturaPies();
      j.rampa = null;
      j.rampaIgnorada = r;
      j.ignorarHasta = ahora + 250;
      j.ultimaSuelta = ahora;
      j.sinSaltarArriba = true; // ↑ no salta hasta que la suelte
      cuerpo.allowGravity = true;
      sprite.setVelocity(0, 0);
      return true;
    }

    // Dibujo: caminando mientras se mueve; quieto, SIEMPRE DE LADO (cuadro 0 de caminar).
    if (dir !== 0) {
      j.mirando = dir > 0;
      sprite.anims.play(j.animacion, true);
      this.sonarPaso(j, 'escalon');
    } else {
      sprite.anims.stop();
      sprite.setTexture(j.nombre, 0);
    }
    sprite.setFlipX(j.mirando);
    return true;
  }

  // Una pisada cada tanto mientras ese jugador camina o trepa.
  sonarPaso(j, nombre) {
    if (this.time.now < (j.proximoPaso || 0) && j.proximoPaso - this.time.now < 1000) return;
    j.proximoPaso = this.time.now + 270;
    sonar(nombre);
  }

  // Controla a UN jugador: caminar, saltar, trepar escaleras y animarse.
  // Modo ?mariana: Camilo va un pasito detrás de ella, haciendo lo mismo.
  seguirAMariana(j) {
    const ella = this.jugadores.find((o) => o.nombre === 'mariana');
    const s = ella.sprite;
    j.sprite.body.reset(s.x + (s.flipX ? -16 : 16), s.y);
    j.sprite.setFlipX(s.flipX);
    if (s.anims.isPlaying) j.sprite.anims.play(j.animacion, true);
    else j.sprite.anims.stop().setFrame(0);
  }

  moverJugador(j) {
    if (j.golpeado) return;

    // Mientras golpea se queda en su sitio (si está en el suelo) y se ve el dibujo de ataque.
    if (j.atacando) {
      if (j.sprite.body.blocked.down) j.sprite.setVelocityX(0);
      this.colocarImagenAtaque(j);
      return;
    }

    const sprite = j.sprite;
    const t = j.teclas;
    const izquierda = t.izq.isDown;
    const derecha = t.der.isDown;
    const arriba = t.arriba.isDown;
    const abajo = t.abajo.isDown;
    const saltar = Phaser.Input.Keyboard.JustDown(t.saltar);
    const cuerpo = sprite.body;

    // ¿Está en una escalera diagonal? Si sí, ella se encarga de todo este cuadro.
    if (this.manejarRampas(j, izquierda, derecha, arriba, abajo, saltar)) return;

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
      if (trepando) this.sonarPaso(j, 'escalon');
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

    // Animación: en el aire = pose fija; caminando = animación; quieto = DE LADO (cuadro 0).
    if (!cuerpo.blocked.down) {
      sprite.anims.stop();
      sprite.setTexture(j.nombre, 1);
    } else if (izquierda || derecha) {
      sprite.anims.play(j.animacion, true);
      this.sonarPaso(j, 'paso');
    } else {
      sprite.anims.stop();
      sprite.setTexture(j.nombre, 0);
    }
    sprite.setFlipX(j.mirando);

    // Saltar: su tecla de salto (o ↑/W cuando no hay escalera cerca).
    if (!arriba) j.sinSaltarArriba = false;
    if ((saltar || (arriba && !j.sinSaltarArriba)) && cuerpo.blocked.down) {
      sprite.setVelocityY(-340);
      sonar('salto');
    }
  }
}

const Nivel2 = crearNivel2(EscenaPrueba);
// ?nivel=2 o ?nivel=3 empiezan directamente en ese nivel (para probarlo).
const ESCENAS =
  {
    2: [Nivel2, EscenaNivel3, EscenaNivel4, EscenaNivel5, EscenaTirolesa, EscenaKFC, EscenaMio, EscenaViajeMio, EscenaLlegada, EscenaMansion, EscenaRio, EscenaTorre, EscenaFinal],
    3: [EscenaNivel3, EscenaNivel4, EscenaNivel5, EscenaTirolesa, EscenaKFC, EscenaMio, EscenaViajeMio, EscenaLlegada, EscenaMansion, EscenaRio, EscenaTorre, EscenaFinal],
    4: [EscenaNivel4, EscenaNivel5, EscenaTirolesa, EscenaKFC, EscenaMio, EscenaViajeMio, EscenaLlegada, EscenaMansion, EscenaRio, EscenaTorre, EscenaFinal],
    5: [EscenaNivel5, EscenaTirolesa, EscenaKFC, EscenaMio, EscenaViajeMio, EscenaLlegada, EscenaMansion, EscenaRio, EscenaTorre, EscenaFinal],
    tirolesa: [EscenaTirolesa, EscenaKFC, EscenaMio, EscenaViajeMio, EscenaLlegada, EscenaMansion, EscenaRio, EscenaTorre, EscenaFinal],
    kfc: [EscenaKFC, EscenaMio, EscenaViajeMio, EscenaLlegada, EscenaMansion, EscenaRio, EscenaTorre, EscenaFinal],
    mio: [EscenaMio, EscenaViajeMio, EscenaLlegada, EscenaMansion, EscenaRio, EscenaTorre, EscenaFinal],
    viaje: [EscenaViajeMio, EscenaLlegada, EscenaMansion, EscenaRio, EscenaTorre, EscenaFinal],
    llegada: [EscenaLlegada, EscenaMansion, EscenaRio, EscenaTorre, EscenaFinal],
    mansion: [EscenaMansion, EscenaRio, EscenaTorre, EscenaFinal],
    rio: [EscenaRio, EscenaTorre, EscenaFinal],
    torre: [EscenaTorre, EscenaFinal],
    final: [EscenaFinal],
  }[PARAMS.get('nivel')] || [...(CON_NOTICIERO ? [EscenaNoticiero] : []), EscenaPrueba, Nivel2, EscenaNivel3, EscenaNivel4, EscenaNivel5, EscenaTirolesa, EscenaKFC, EscenaMio, EscenaViajeMio, EscenaLlegada, EscenaMansion, EscenaRio, EscenaTorre, EscenaFinal];

const config = {
  type: Phaser.AUTO,
  width: ANCHO * ZOOM,
  height: ALTO * ZOOM,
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
  // La primera de la lista es la que arranca.
  scene: ESCENAS,
};

// Guardamos el juego en window.juego solo para poder inspeccionarlo desde la consola.
window.juego = new Phaser.Game(config);
ponerPausa(window.juego);
