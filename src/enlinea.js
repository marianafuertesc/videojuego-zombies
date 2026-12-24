// Jugar en línea, cada uno en su computador.
//
// El computador de Mariana corre el juego y le manda a Camilo la imagen y el sonido; el de
// Camilo le devuelve las teclas y el mouse. Así todos los niveles sirven tal como están.
// PeerJS solo presenta a los dos computadores: después hablan directo entre ellos.
import Peer from 'peerjs';
import { EN_LINEA } from './modo.js';
import { audioParaEnviar } from './sonidos.js';

// En línea los dos usan las mismas teclas. Aquí se traducen a las que el juego ya conoce
// para cada personaje: [tecla que se oprime] -> [tecla de ese personaje].
const DE_MARIANA = { ArrowLeft: 'KeyA', ArrowRight: 'KeyD', ArrowUp: 'KeyW', ArrowDown: 'KeyS', ShiftLeft: 'KeyF', ShiftRight: 'KeyF' };
const DE_CAMILO = {
  ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight', ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown',
  Space: 'Enter', Enter: 'Enter', KeyF: 'ShiftLeft', ShiftLeft: 'ShiftLeft', ShiftRight: 'ShiftLeft',
  Digit1: 'Digit1', Digit2: 'Digit2', Digit3: 'Digit3',
};
const NUMERO = {
  ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Enter: 13, ShiftLeft: 16,
  KeyA: 65, KeyD: 68, KeyW: 87, KeyS: 83, KeyF: 70, Digit1: 49, Digit2: 50, Digit3: 51,
};
const AYUDA = 'Flechas: moverse · Espacio: saltar · F: golpear o disparar · ↓: recargar · Enter: diálogos';

function teclear(tipo, code) {
  const n = NUMERO[code];
  window.dispatchEvent(new KeyboardEvent(tipo, { code, key: code, keyCode: n, which: n, bubbles: true }));
}

// --- La pantalla de antes de empezar ------------------------------------------------------
function panel(titulo) {
  const fondo = document.createElement('div');
  fondo.id = 'sala';
  const h = document.createElement('h1');
  h.textContent = titulo;
  fondo.append(h);
  document.body.append(fondo);
  const poner = (tipo, texto, clase) => {
    const e = document.createElement(tipo);
    e.textContent = texto;
    if (clase) e.className = clase;
    fondo.append(e);
    return e;
  };
  return { fondo, poner };
}

// El enlace siempre es el mismo en este computador, aunque se cierre la página.
function codigoDeSala() {
  let codigo = localStorage.getItem('sala');
  if (!codigo) {
    codigo = Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => (b % 36).toString(36)).join('');
    localStorage.setItem('sala', codigo);
  }
  return codigo;
}

// --- El computador de Mariana --------------------------------------------------------------
function anfitriona(crearJuego) {
  const codigo = codigoDeSala();
  const enlace = `${location.origin}${location.pathname}?sala=${codigo}`;
  const { fondo, poner } = panel('Jugar con Camilo');
  poner('p', '1. Mándale este enlace:');
  const caja = poner('input', '');
  caja.value = enlace;
  caja.readOnly = true;
  const copiar = poner('button', 'Copiar enlace');
  copiar.onclick = () => {
    caja.select();
    navigator.clipboard?.writeText(enlace);
    copiar.textContent = '¡Copiado!';
  };
  const estado = poner('p', 'Conectando...', 'estado');
  const empezar = poner('button', 'Empezar', 'grande');
  empezar.disabled = true;
  poner('p', `Tú eres Mariana. ${AYUDA}`, 'ayuda');
  poner('p', 'Deja esta ventana a la vista mientras juegan: si la minimizas, el juego se detiene.', 'ayuda');

  let invitado = null; // el canal de datos con Camilo
  let juego = null;
  let imagen = null;
  let llamada = null;
  const hundidas = new Set();

  const soltarTodo = () => {
    for (const code of hundidas) teclear('keyup', code);
    hundidas.clear();
    EN_LINEA.raton.abajo = false;
  };

  const transmitir = () => {
    if (!juego || !invitado) return;
    if (!imagen) {
      imagen = juego.canvas.captureStream(30);
      // Que se vean nítidas las letras: mejor perder cuadros que definición.
      for (const pista of imagen.getVideoTracks()) pista.contentHint = 'detail';
      const audio = audioParaEnviar();
      if (audio) for (const pista of audio.getAudioTracks()) imagen.addTrack(pista);
    }
    llamada?.close();
    llamada = peer.call(invitado.peer, imagen);
    for (const envio of llamada.peerConnection.getSenders()) {
      if (envio.track?.kind !== 'video') continue;
      const ajustes = envio.getParameters();
      if (!ajustes.encodings?.length) continue;
      ajustes.encodings[0].maxBitrate = 4_000_000;
      envio.setParameters(ajustes).catch(() => {});
    }
  };

  const recibir = (m) => {
    if (m.t === 'tecla') {
      if (!Object.values(DE_CAMILO).includes(m.code)) return;
      if (m.tipo === 'keydown') hundidas.add(m.code);
      else hundidas.delete(m.code);
      teclear(m.tipo === 'keydown' ? 'keydown' : 'keyup', m.code);
    } else if (m.t === 'raton') {
      Object.assign(EN_LINEA.raton, { x: m.x, y: m.y, abajo: m.abajo });
      if (!juego || EN_LINEA.miraAparte) return;
      const r = juego.canvas.getBoundingClientRect();
      juego.canvas.dispatchEvent(new MouseEvent(m.tipo, {
        clientX: r.left + m.x * r.width, clientY: r.top + m.y * r.height, button: m.button, buttons: m.buttons, bubbles: true,
      }));
    }
  };

  let peer;
  const abrir = () => {
    peer = new Peer('vz-' + codigo);
    peer.on('open', () => !invitado && (estado.textContent = 'Esperando a Camilo...'));
    peer.on('connection', (canal) => {
      canal.on('open', () => {
        invitado = canal;
        estado.textContent = '¡Camilo está conectado!';
        empezar.disabled = false;
        transmitir();
      });
      canal.on('data', recibir);
      canal.on('close', () => {
        if (invitado !== canal) return;
        invitado = null;
        soltarTodo();
        estado.textContent = 'Camilo se desconectó. Puede volver a entrar con el mismo enlace.';
      });
    });
    peer.on('disconnected', () => !peer.destroyed && peer.reconnect());
    peer.on('error', (e) => {
      estado.textContent = 'Problema de conexión, reintentando...';
      // Al recargar la página, el nombre de la sala tarda un momento en quedar libre.
      if (e.type === 'unavailable-id') {
        peer.destroy();
        setTimeout(abrir, 3000);
      }
    });
  };
  abrir();

  // Las teclas de este computador son las de Mariana.
  for (const tipo of ['keydown', 'keyup']) {
    window.addEventListener(tipo, (e) => {
      const code = DE_MARIANA[e.code];
      if (!e.isTrusted || !code) return;
      e.preventDefault();
      e.stopImmediatePropagation(); // que las flechas no muevan también a Camilo
      if (!e.repeat) teclear(tipo, code);
    }, true);
  }

  empezar.onclick = () => {
    fondo.remove();
    EN_LINEA.activo = true;
    juego = crearJuego();
    juego.events.once('ready', () => setTimeout(transmitir, 300));
  };
}

// --- El computador de Camilo ---------------------------------------------------------------
function invitado(codigo) {
  const { fondo, poner } = panel('Tienes una sorpresa de Mariana');
  const entrar = poner('button', 'Entrar', 'grande');
  const estado = poner('p', '', 'estado');
  poner('p', `Tú eres Camilo. ${AYUDA}`, 'ayuda');

  const video = document.createElement('video');
  video.id = 'pantalla-remota';
  video.autoplay = true;
  video.playsInline = true;

  let canal = null;
  const enviar = (m) => canal?.open && canal.send(m);
  const hundidas = new Set();

  entrar.onclick = () => {
    entrar.disabled = true;
    estado.textContent = 'Conectando...';
    const peer = new Peer();
    const conectar = () => {
      canal = peer.connect('vz-' + codigo, { reliable: true });
      canal.on('open', () => (estado.textContent = '¡Listo! Esperando a que Mariana le dé a Empezar...'));
      canal.on('close', () => {
        estado.textContent = 'Se perdió la conexión, reintentando...';
        document.body.append(fondo);
        video.remove();
        setTimeout(conectar, 2000);
      });
    };
    peer.on('open', conectar);
    peer.on('call', (llamada) => {
      llamada.answer();
      llamada.on('stream', (imagen) => {
        if (video.srcObject !== imagen) video.srcObject = imagen;
        fondo.remove();
        document.body.append(video);
        video.play().catch(() => {});
      });
    });
    peer.on('error', (e) => {
      estado.textContent = 'Todavía no encuentro la partida. Dile a Mariana que abra el juego...';
      if (e.type === 'peer-unavailable') setTimeout(conectar, 2500);
    });
  };

  for (const tipo of ['keydown', 'keyup']) {
    window.addEventListener(tipo, (e) => {
      const code = DE_CAMILO[e.code];
      if (!code || !canal) return;
      e.preventDefault();
      if (e.repeat) return;
      if (tipo === 'keydown') hundidas.add(code);
      else hundidas.delete(code);
      enviar({ t: 'tecla', tipo, code });
    });
  }
  window.addEventListener('blur', () => {
    for (const code of hundidas) enviar({ t: 'tecla', tipo: 'keyup', code });
    hundidas.clear();
  });

  // El mouse: la posición se manda en proporción a la imagen (sin las franjas negras).
  for (const tipo of ['mousemove', 'mousedown', 'mouseup']) {
    video.addEventListener(tipo, (e) => {
      e.preventDefault();
      if (!video.videoWidth) return;
      const r = video.getBoundingClientRect();
      const f = Math.min(r.width / video.videoWidth, r.height / video.videoHeight);
      const w = video.videoWidth * f;
      const h = video.videoHeight * f;
      enviar({
        t: 'raton', tipo, button: e.button, buttons: e.buttons, abajo: e.buttons > 0,
        x: Math.min(1, Math.max(0, (e.clientX - r.left - (r.width - w) / 2) / w)),
        y: Math.min(1, Math.max(0, (e.clientY - r.top - (r.height - h) / 2) / h)),
      });
    });
  }
  video.addEventListener('contextmenu', (e) => e.preventDefault());
}

// Decide qué mostrar al abrir la página. `crearJuego` arranca Phaser y devuelve el juego.
export function iniciar(crearJuego) {
  const parametros = new URLSearchParams(location.search);
  const sala = parametros.get('sala');
  if (sala) return invitado(sala);
  // Con otros parámetros (?nivel=, ?mariana...) se entra directo, como siempre.
  if (location.search) return crearJuego();
  const { fondo, poner } = panel('Videojuego Zombies');
  const enLinea = poner('button', 'Jugar con Camilo (en línea)', 'grande');
  const aqui = poner('button', 'Jugar los dos en este computador');
  enLinea.onclick = () => {
    fondo.remove();
    anfitriona(crearJuego);
  };
  aqui.onclick = () => {
    fondo.remove();
    crearJuego();
  };
}
