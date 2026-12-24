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

// La foto de perfil de Soto: su cara recortada en un círculo.
export function perfilDeSoto(escena) {
  if (escena.textures.exists('soto-perfil')) return 'soto-perfil';
  const cara = escena.textures.get(caraDeSoto(escena)).getSourceImage();
  const lienzo = escena.textures.createCanvas('soto-perfil', 19, 19);
  const g = lienzo.getContext();
  g.beginPath();
  g.arc(9.5, 9.5, 9.5, 0, Math.PI * 2);
  g.clip();
  g.fillStyle = '#8fd0f5';
  g.fillRect(0, 0, 19, 19);
  g.drawImage(cara, 0, 3, 18, 18, 1, 1, 18, 18);
  lienzo.refresh();
  return 'soto-perfil';
}

// El mapa que tapa la pantalla del celular: dónde están ustedes y dónde está Soto.
export function ponerMapa(escena, cel) {
  const g = escena.add.graphics().setPosition(-CX, -CY);
  cel.add(g);
  const texto = (x, y, t, tam, color, fondo) => {
    const obj = escena.add.text(x - CX, y - CY, t, { fontFamily: 'monospace', fontSize: `${tam}px`, color, resolution: 3 }).setOrigin(0.5);
    if (fondo) obj.setBackgroundColor(fondo).setPadding(2, 1, 2, 1);
    cel.add(obj);
    return obj;
  };

  g.fillStyle(0xe8e4d8).fillRect(146, 28, 108, 186); // el suelo del mapa
  g.fillStyle(0xbfe0a8).fillRect(150, 40, 30, 34).fillRect(214, 150, 36, 30); // parques
  g.lineStyle(9, 0x8fc4ee).lineBetween(146, 112, 190, 100).lineBetween(190, 100, 254, 118); // el río
  g.fillStyle(0xffffff);
  for (const y of [36, 80, 140, 186]) g.fillRect(146, y, 108, 6); // calles
  for (const x of [156, 196, 232]) g.fillRect(x, 28, 6, 186);
  g.fillStyle(0xcfc6e8).fillRect(204, 46, 26, 30); // el centro comercial

  // La ruta desde el KFC hasta Soto, a rayitas.
  const ruta = [[172, 189], [199, 189], [199, 83], [217, 83], [217, 74]];
  g.fillStyle(0x2d7fe0);
  for (let i = 1; i < ruta.length; i++) {
    const [x0, y0] = ruta[i - 1];
    const [x1, y1] = ruta[i];
    const pasos = Math.floor(Math.hypot(x1 - x0, y1 - y0) / 6);
    for (let p = 0; p <= pasos; p++) g.fillCircle(x0 + ((x1 - x0) * p) / pasos, y0 + ((y1 - y0) * p) / pasos, 1.6);
  }
  // Ustedes (punto azul) y Soto (alfiler rojo que salta).
  g.fillStyle(0xffffff).fillCircle(172, 189, 6);
  g.fillStyle(0x2d7fe0).fillCircle(172, 189, 4);
  texto(174, 201, 'Ustedes (KFC)', 6, '#17121c', '#ffffff');
  // El pin, con la foto de perfil de Soto dentro del círculo.
  const fondoPin = escena.add.graphics();
  fondoPin.fillStyle(0x17121c).fillTriangle(-11, -15, 11, -15, 0, 2).fillCircle(0, -24, 16);
  fondoPin.fillStyle(0xe0332b).fillTriangle(-9, -15, 9, -15, 0, -1).fillCircle(0, -24, 14.5);
  const foto = escena.add.image(0, -24, perfilDeSoto(escena)).setDisplaySize(24, 24);
  const alfiler = escena.add.container(217 - CX, 73 - CY, [fondoPin, foto]);
  cel.add(alfiler);
  escena.tweens.add({ targets: alfiler, y: alfiler.y - 5, duration: 380, yoyo: true, repeat: -1 });
  texto(218, 89, 'Soto', 7, '#ffffff', '#e0332b');

  // Las barras de arriba y abajo.
  const barras = escena.add.graphics().setPosition(-CX, -CY);
  barras.fillStyle(0x17171f).fillRect(146, 12, 108, 18).fillRect(146, 207, 108, 7);
  barras.fillStyle(0x0b0a10).fillRoundedRect(188, 6, 24, 6, 3);
  cel.add(barras);
  texto(200, 21, 'Ubicación de Soto', 7.5, '#ffffff');
}

// Soto de cuerpo entero con los dientes y las gafas en blanco (en el dibujo son huecos).
export function sotoLleno(escena) {
  if (escena.textures.exists('soto-lleno')) return 'soto-lleno';
  const hoja = escena.textures.get('soto').getSourceImage();
  const [W, H, CABEZA] = [24, 47, 22];
  const lienzo = escena.textures.createCanvas('soto-lleno', hoja.width, H);
  const g = lienzo.getContext();
  g.drawImage(hoja, 0, 0);
  for (let f = 0; f * W < hoja.width; f++) {
    const datos = g.getImageData(f * W, 0, W, H);
    const hueco = (i) => datos.data[i * 4 + 3] < 128;
    const fondo = new Set();
    const porVer = [];
    for (let i = 0; i < W * H; i++) {
      if ((i % W === 0 || i % W === W - 1 || i < W || i >= W * (H - 1)) && hueco(i)) porVer.push(i);
    }
    while (porVer.length) {
      const i = porVer.pop();
      if (fondo.has(i)) continue;
      fondo.add(i);
      for (const v of [i % W ? i - 1 : -1, i % W < W - 1 ? i + 1 : -1, i - W, i + W]) {
        if (v >= 0 && v < W * H && hueco(v) && !fondo.has(v)) porVer.push(v);
      }
    }
    // Solo en la cabeza: entre los brazos y el cuerpo sí debe verse el fondo.
    for (let i = 0; i < W * CABEZA; i++) if (hueco(i) && !fondo.has(i)) datos.data.set([255, 255, 255, 255], i * 4);
    g.putImageData(datos, f * W, 0);
    lienzo.add(f, 0, f * W, 0, W, H);
  }
  lienzo.refresh();
  return 'soto-lleno';
}
