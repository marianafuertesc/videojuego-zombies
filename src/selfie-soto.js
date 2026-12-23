// El celular que sale en el KFC: una selfie de Soto, sonriente, con zombis atrás y su
// mensaje pidiendo ayuda. Se dibuja sobre una escena de 400x225.

const CX = 200; // centro del celular
const CY = 112;

// La cara de Soto (cuadro 6: sonriente y con el pulgar arriba). En ese dibujo los dientes y
// las gafas quedaron transparentes, así que aquí se rellenan de blanco.
function caraDeSoto(escena) {
  if (escena.textures.exists('soto-selfie')) return 'soto-selfie';
  const [W, H] = [24, 34];
  const lienzo = escena.textures.createCanvas('soto-selfie', W, H);
  const g = lienzo.getContext();
  g.drawImage(escena.textures.get('soto').getSourceImage(), 6 * W, 0, W, H, 0, 0, W, H);
  const datos = g.getImageData(0, 0, W, H);
  const hueco = (i) => datos.data[i * 4 + 3] < 128;
  // Lo transparente que se toca con el borde es el fondo; lo encerrado son huecos.
  const fondo = new Set();
  const porVer = [];
  for (let i = 0; i < W * H; i++) {
    const enBorde = i % W === 0 || i % W === W - 1 || i < W || i >= W * (H - 1);
    if (enBorde && hueco(i)) porVer.push(i);
  }
  while (porVer.length) {
    const i = porVer.pop();
    if (fondo.has(i)) continue;
    fondo.add(i);
    for (const v of [i % W && i - 1, i % W < W - 1 && i + 1, i >= W && i - W, i < W * (H - 1) && i + W]) {
      if (v !== false && hueco(v) && !fondo.has(v)) porVer.push(v);
    }
  }
  for (let i = 0; i < W * H; i++) if (hueco(i) && !fondo.has(i)) datos.data.set([255, 255, 255, 255], i * 4);
  g.putImageData(datos, 0, 0);
  lienzo.refresh();
  return 'soto-selfie';
}

// Arma el celular (todavía sin el mensaje) y lo devuelve como un solo objeto.
export function crearCelular(escena) {
  const cel = escena.add.container(CX, CY).setDepth(70);
  // Todo se dibuja con medidas de la pantalla; esto las pasa a "desde el centro".
  const g = escena.add.graphics().setPosition(-CX, -CY);
  cel.add(g);
  const poli = (color, puntos) => g.fillStyle(color).fillPoints(puntos.map(([x, y]) => ({ x, y })), true);

  // El cuerpo del smartphone.
  g.fillStyle(0x0b0a10).fillRoundedRect(140, 3, 120, 219, 14);
  g.lineStyle(1.5, 0x6a6a78).strokeRoundedRect(140, 3, 120, 219, 14);
  g.fillStyle(0x3a3a46).fillRect(260, 50, 3, 24).fillRect(137, 40, 3, 14).fillRect(137, 58, 3, 14);

  // La foto: cielo de apocalipsis, edificios quemados y la calle.
  [0x7a2e3a, 0xa8433a, 0xd0663a, 0xe88f45, 0xf2b25a].forEach((c, i) => g.fillStyle(c).fillRect(146, 26 + i * 22, 108, 22));
  for (const [x, y, w] of [[146, 70, 24], [172, 92, 18], [212, 82, 20], [234, 60, 20]]) {
    g.fillStyle(0x3a2430).fillRect(x, y, w, 136 - y);
    g.fillStyle(0xffc04a);
    for (let v = y + 6; v < 122; v += 11) g.fillRect(x + 4, v, 4, 4);
  }
  g.fillStyle(0x4a4450).fillRect(146, 132, 108, 48);

  // Las barras de arriba y abajo.
  g.fillStyle(0x17171f).fillRect(146, 12, 108, 16).fillRect(146, 180, 108, 34);
  g.fillStyle(0x0b0a10).fillRoundedRect(188, 6, 24, 6, 3); // la cámara de adelante
  g.fillStyle(0x58c86a).fillCircle(154, 20, 3);

  const texto = (x, y, t, tam, color) => {
    const obj = escena.add.text(x - CX, y - CY, t, { fontFamily: 'monospace', fontSize: `${tam}px`, color, resolution: 3 }).setOrigin(0, 0.5);
    cel.add(obj);
    return obj;
  };
  texto(161, 20, 'Soto', 8, '#ffffff');
  texto(226, 20, '12:40', 6, '#c8c8d4');

  // Zombis detrás de él.
  for (const [clave, x, y, tam, mira] of [['zombi', 162, 112, 1.3, true], ['zombi_balde', 238, 140, 1.35, false], ['zombi_chica', 226, 92, 0.85, false]]) {
    const z = escena.add.sprite(x - CX, y - CY, clave, 5).setOrigin(0.5, 1).setScale(tam).setFlipX(mira);
    cel.add(z);
    escena.tweens.add({ targets: z, y: z.y - 3, duration: 450 + x, yoyo: true, repeat: -1 });
  }

  // Soto, muy cerca de la cámara.
  const soto = escena.add.image(196 - CX, 71 - CY, caraDeSoto(escena)).setOrigin(0.5, 0).setScale(3.2);
  cel.add(soto);

  // Su brazo estirado, sosteniendo el celular con el que se toma la foto.
  const brazo = escena.add.graphics().setPosition(-CX, -CY);
  brazo.fillStyle(0x17121c).fillPoints([{ x: 180, y: 144 }, { x: 192, y: 160 }, { x: 160, y: 181 }, { x: 146, y: 181 }, { x: 146, y: 168 }], true);
  brazo.fillStyle(0xf6b98a).fillPoints([{ x: 180, y: 147 }, { x: 189, y: 160 }, { x: 159, y: 180 }, { x: 148, y: 180 }, { x: 148, y: 170 }], true);
  brazo.fillStyle(0x1c1a20).fillPoints([{ x: 180, y: 145 }, { x: 191, y: 160 }, { x: 180, y: 168 }, { x: 170, y: 153 }], true); // la manga
  cel.add(brazo);
  return cel;
}

// El cuadro de texto con el mensaje, debajo de la foto.
export function ponerMensaje(escena, cel, mensaje) {
  const fondo = escena.add.graphics().setPosition(-CX, -CY);
  fondo.fillStyle(0xffffff).fillRoundedRect(150, 184, 100, 28, 6).fillTriangle(156, 186, 166, 186, 154, 178);
  const texto = escena.add.text(200 - CX, 198 - CY, mensaje, { fontFamily: 'monospace', fontSize: '8px', color: '#17121c', resolution: 3, align: 'center', wordWrap: { width: 94 } }).setOrigin(0.5);
  cel.add([fondo, texto]);
}
