import { PISOS_Y } from './alcantarilla-arte.js';

// Cosas extra de las alcantarillas: bichos de adorno, la reja de la entrada y las
// burbujas de conversación.

// Dibuja una textura a partir de rectángulos [color, x, y, ancho, alto].
function textura(escena, clave, ancho, alto, cuadros) {
  if (escena.textures.exists(clave)) return;
  const t = escena.textures.createCanvas(clave, ancho, alto);
  const c = t.getContext();
  for (const [color, x, y, w, h] of cuadros) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  t.refresh();
}

function crearBichos(escena) {
  // Todos miran a la DERECHA. Cada uno tiene 2 cuadros para que mueva las patas.
  const patas = (xs, f, color) => xs.flatMap((x, i) => {
    const d = (i + f) % 2;
    return [[color, x + d, 0, 1, 3], [color, x + 1 - d, 7, 1, 3]];
  });
  for (const f of [0, 1]) {
    textura(escena, 'escarabajo' + f, 14, 10, [
      ...patas([3, 6, 9], f, '#0a0a0a'),
      ['#0b2e2a', 2, 2, 8, 6], ['#1f8f6a', 3, 3, 6, 4], ['#9ff5cf', 4, 3, 2, 1], ['#0b2e2a', 3, 5, 6, 1],
      ['#111', 10, 3, 3, 4], ['#111', 13, 2, 1, 1], ['#111', 13, 7, 1, 1],
    ]);
    textura(escena, 'cucaracha' + f, 14, 10, [
      ...patas([3, 6, 8], f, '#2a1608'),
      ['#6b3a17', 1, 3, 10, 4], ['#9c5a26', 2, 3, 7, 1], ['#3d200c', 11, 3, 2, 4],
      ['#3d200c', 12, 1, 2, 1], ['#3d200c', 12, 8, 2, 1],
    ]);
    textura(escena, 'arana' + f, 14, 10, [
      ...patas([2, 4, 9, 11], f, '#000000'),
      ['#17121c', 3, 2, 6, 6], ['#2c2435', 4, 3, 3, 2], ['#17121c', 9, 3, 3, 4], ['#ff3030', 11, 4, 1, 1],
    ]);
  }
}

// Bichos que caminan por las paredes del fondo. No tocan a nadie: solo adornan.
export function ponerBichos(escena) {
  crearBichos(escena);
  const tipos = ['escarabajo', 'cucaracha', 'arana'];
  PISOS_Y.forEach((piso, n) => {
    for (let i = 0; i < 9; i++) {
      const tipo = tipos[(i + n) % 3];
      const x = 160 + i * 245 + Phaser.Math.Between(-40, 40);
      const y = piso - Phaser.Math.Between(30, 135);
      const b = escena.add.image(x, y, tipo + '0').setDepth(-6);
      let cuadro = 0;
      escena.time.addEvent({
        delay: 130,
        loop: true,
        callback: () => {
          if (b.moviendo) b.setTexture(tipo + (cuadro = 1 - cuadro));
        },
      });
      // Camina hasta un punto cercano, se queda quieto un ratico y vuelve a empezar.
      const caminar = () => {
        const nx = Phaser.Math.Clamp(b.x + Phaser.Math.Between(-90, 90), 80, 2320);
        const ny = Phaser.Math.Clamp(b.y + Phaser.Math.Between(-40, 40), piso - 140, piso - 20);
        b.setRotation(Math.atan2(ny - b.y, nx - b.x));
        b.moviendo = true;
        escena.tweens.add({
          targets: b,
          x: nx,
          y: ny,
          duration: Phaser.Math.Distance.Between(b.x, b.y, nx, ny) * 30 + 200,
          onComplete: () => {
            b.moviendo = false;
            escena.time.delayedCall(Phaser.Math.Between(200, 2000), caminar);
          },
        });
      };
      caminar();
    }
  });
  crearRataJefa(escena);
}

// La textura de la rata gigante: 3 cuadros de 48x28 que miran a la izquierda.
function crearRataJefa(escena) {
  if (!escena.textures.exists('rata-jefa')) {
    const t = escena.textures.createCanvas('rata-jefa', 144, 28);
    const c = t.getContext();
    for (const f of [0, 1, 2]) {
      const o = f * 48;
      const r = (color, x, y, w, h) => {
        c.fillStyle = color;
        c.fillRect(o + x, y, w, h);
      };
      // cola
      r('#c87878', 39, 19, 6, 2);
      r('#c87878', 44, f === 1 ? 14 : 16, 3, 5);
      // cuerpo encorvado y lomo erizado
      r('#160f12', 14, 6, 26, 19);
      r('#160f12', 18, 4, 18, 3);
      r('#4a3a40', 15, 7, 24, 17);
      r('#5e4a50', 19, 6, 16, 8);
      r('#77606a', 21, 7, 10, 2);
      for (let x = 18; x < 37; x += 4) r('#160f12', x, 2, 2, 3);
      // cicatriz y manchas radiactivas
      r('#d99090', 28, 11, 7, 1);
      r('#7cff4a', 33, 16, 3, 3);
      r('#7cff4a', 24, 19, 2, 2);
      // cabeza y hocico
      r('#160f12', 3, 9, 14, 13);
      r('#5e4a50', 4, 10, 12, 11);
      r('#5e4a50', 1, 15, 4, 5);
      r('#e89a9a', 0, 15, 2, 3);
      // oreja rota
      r('#160f12', 12, 3, 7, 8);
      r('#d98a8a', 13, 4, 5, 6);
      r('#160f12', 15, 3, 2, 3);
      // ojo rojo y ceja
      r('#ff2a2a', 7, 12, 4, 3);
      r('#ffd0d0', 8, 12, 1, 1);
      r('#160f12', 6, 11, 6, 1);
      // dientes (en el cuadro 2 abre la boca: ataque)
      r('#160f12', 2, 20, 10, f === 2 ? 5 : 1);
      for (const x of [3, 6, 9]) r('#fff6c8', x, 20, 1, f === 2 ? 3 : 2);
      // patas con garras
      const paso = f === 1 ? 3 : 0;
      for (const x of [14 - paso, 24 + paso, 33 - paso]) {
        r('#c87878', x, 24, 5, 3);
        r('#fff6c8', x - 1, 26, 2, 1);
      }
      t.add(f, 0, o, 0, 48, 28);
    }
    t.refresh();
  }
  escena.animacion({ key: 'jefa-correr', frames: [{ key: 'rata-jefa', frame: 0 }, { key: 'rata-jefa', frame: 1 }], frameRate: 7, repeat: -1 });
}

// La reja de hierro que tapa la bajada. Cuando alguien se acerca, se levanta girando sobre
// su bisagra (a la derecha) y deja libre el hueco.
export function ponerReja(escena, x, suelo) {
  const hierro = [['#101214', 0, 0, 52, 10], ['#5d666e', 1, 1, 50, 8], ['#9aa5ad', 1, 1, 50, 2]];
  for (let i = 5; i < 48; i += 7) hierro.push(['#0a0c0e', i, 3, 4, 5]);
  hierro.push(['#e8b92c', 2, 8, 6, 1], ['#e8b92c', 44, 8, 6, 1], ['#c9d0d5', 3, 4, 2, 2]);
  textura(escena, 'reja-piso', 52, 10, hierro);

  const marco = escena.add.graphics().setDepth(-4);
  marco.fillStyle(0x101214, 1).fillRect(x - 30, suelo - 2, 60, 5);
  marco.fillStyle(0x7b848b, 1).fillRect(x - 29, suelo - 1, 4, 3).fillRect(x + 25, suelo - 1, 4, 3);
  const tapa = escena.add.image(x + 26, suelo - 3, 'reja-piso').setOrigin(1, 0.5).setDepth(-3);
  marco.fillStyle(0xc9d0d5, 1).fillCircle(x + 26, suelo - 3, 3); // bisagra

  const bloqueo = escena.plataformas.create(x, suelo + 8, 'bloque').setDisplaySize(40, 16).setVisible(false).refreshBody();
  let abierta = false;
  const revisar = () => {
    if (abierta || !escena.jugadores) return;
    if (!escena.jugadores.some((j) => Math.abs(j.sprite.x - x) < 75 && Math.abs(j.sprite.body.bottom - suelo) < 20)) return;
    abierta = true;
    escena.mostrarMensaje('¡La reja se está abriendo!', '#ffe08a');
    // Primero tiembla (está oxidada) y después se levanta.
    escena.tweens.add({ targets: tapa, y: suelo - 5, duration: 60, yoyo: true, repeat: 5 });
    escena.tweens.add({
      targets: tapa,
      angle: 100, // gira hasta quedar parada
      delay: 750,
      duration: 1100,
      ease: 'Back.easeOut',
      onStart: () => {
        escena.cameras.main.shake(300, 0.003);
        for (let i = 0; i < 14; i++) {
          const polvo = escena.add.rectangle(x + Phaser.Math.Between(-24, 24), suelo, 2, 2, 0xc8a070).setDepth(-2);
          escena.tweens.add({ targets: polvo, y: suelo - Phaser.Math.Between(10, 30), alpha: 0, duration: 700, onComplete: () => polvo.destroy() });
        }
      },
      onComplete: () => bloqueo.destroy(),
    });
  };
  escena.events.on('update', revisar);
  escena.events.once('shutdown', () => escena.events.off('update', revisar));
  return { abierta: () => abierta };
}

// Un globo de cómic: borde negro grueso, esquinas redondas, sombra y pico. El punto (0, 0)
// del globo es la punta del pico.
function globoComic(escena, frase) {
  const letras = escena.add
    .text(0, 0, frase, {
      fontFamily: '"Comic Sans MS", "Comic Neue", cursive',
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#111111',
      align: 'center',
      wordWrap: { width: 120 },
    })
    .setOrigin(0.5);
  const w = Math.ceil(letras.width) + 18;
  const h = Math.ceil(letras.height) + 12;
  letras.setPosition(0, -10 - h / 2);
  const g = escena.add.graphics();
  const forma = (color, dx, dy, borde) => {
    g.fillStyle(color, 1);
    g.fillRoundedRect(-w / 2 - borde + dx, -10 - h - borde + dy, w + borde * 2, h + borde * 2, 11);
    g.fillTriangle(-9 - borde + dx, -12 + dy, 5 + borde + dx, -12 + dy, -3 + dx, 1 + borde + dy);
  };
  forma(0x000000, 3, 3, 1); // sombra
  forma(0x111111, 0, 0, 2); // borde
  forma(0xfffdf0, 0, 0, 0); // relleno
  return escena.add.container(0, 0, [g, letras]).setDepth(11); // por encima de los marcadores
}

// Burbujas de texto sobre la cabeza, una detrás de otra, sin pausar el juego.
export function decir(escena, lineas) {
  let n = 0;
  const siguiente = () => {
    if (n >= lineas.length || escena.muerto || escena.terminando) return;
    const [quien, texto] = lineas[n++];
    const dueno = escena.jugadores.find((j) => j.nombre === quien.toLowerCase());
    const sigue = (dueno || escena.jugadores[0]).sprite;
    // (Si juega una sola persona, la burbuja dice quién habla.)
    const burbuja = globoComic(escena, dueno ? texto : `${quien}: ${texto}`);
    const seguir = () => burbuja.setPosition(Math.round(sigue.x), Math.round(sigue.y - 42));
    seguir();
    escena.events.on('postupdate', seguir);
    // Aparece "inflándose" y se queda meneándose un poquito.
    burbuja.setScale(0).setAngle(-8);
    escena.tweens.add({
      targets: burbuja,
      scale: 1,
      duration: 280,
      ease: 'Back.easeOut',
      onComplete: () => escena.tweens.add({ targets: burbuja, angle: { from: -2, to: 2 }, duration: 450, yoyo: true, repeat: -1 }),
    });
    escena.time.delayedCall(3400, () => {
      escena.events.off('postupdate', seguir);
      escena.tweens.killTweensOf(burbuja);
      burbuja.destroy();
      siguiente();
    });
  };
  siguiente();
}
