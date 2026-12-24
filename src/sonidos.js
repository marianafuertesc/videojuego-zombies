// Todos los efectos de sonido del juego. No hay archivos de audio: cada sonido se
// "fabrica" con la tarjeta de sonido (Web Audio), como en las consolas antiguas.
// Para usar uno: sonar('salto'). La tecla M apaga y prende el sonido.

let ctx = null;
let salida = null;
let ruidoBase = null;
let silencio = false;
let enPausa = false;
const ultimo = {}; // para no repetir el mismo sonido demasiado seguido

function audio() {
  if (!ctx) {
    const Clase = window.AudioContext || window.webkitAudioContext;
    if (!Clase) return null;
    ctx = new Clase();
    salida = ctx.createGain();
    salida.gain.value = silencio ? 0 : 0.5;
    salida.connect(ctx.destination);
    ruidoBase = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const datos = ruidoBase.getChannelData(0);
    for (let i = 0; i < datos.length; i++) datos[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended' && !enPausa) ctx.resume();
  return ctx;
}

// Para el botón de pausa: detiene todo el sonido (también la música) y lo retoma.
export function pausarSonido(si) {
  enPausa = si;
  if (!ctx) return;
  if (si) ctx.suspend();
  else ctx.resume();
}

// El sonido del juego, para mandárselo al otro computador en la partida en línea.
export function audioParaEnviar() {
  if (!audio()) return null;
  const destino = ctx.createMediaStreamDestination();
  salida.connect(destino);
  return destino.stream;
}

// El navegador solo deja sonar después de que alguien toca una tecla o hace clic.
window.addEventListener('keydown', (e) => {
  audio();
  if (e.code === 'KeyM' && salida) {
    silencio = !silencio;
    salida.gain.value = silencio ? 0 : 0.5;
  }
});
window.addEventListener('pointerdown', () => audio());

// Una nota que va de la frecuencia f0 a la f1. `t` = cuándo empieza (segundos desde ya).
function tono(f0, f1, dur, vol = 0.2, tipo = 'square', t = 0) {
  const a = ctx.currentTime + t;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(f0, a);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), a + dur);
  g.gain.setValueAtTime(vol, a);
  g.gain.exponentialRampToValueAtTime(0.001, a + dur);
  o.connect(g).connect(salida);
  o.start(a);
  o.stop(a + dur + 0.02);
}

// Ruido filtrado: golpes, pisadas, explosiones.
function ruido(dur, vol = 0.2, f0 = 1000, f1 = f0, t = 0, tipo = 'lowpass') {
  const a = ctx.currentTime + t;
  const s = ctx.createBufferSource();
  s.buffer = ruidoBase;
  s.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = tipo;
  f.frequency.setValueAtTime(f0, a);
  f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), a + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, a);
  g.gain.exponentialRampToValueAtTime(0.001, a + dur);
  s.connect(f).connect(g).connect(salida);
  s.start(a, Math.random() * 0.5);
  s.stop(a + dur + 0.02);
}

// Una "voz" de videojuego: la nota baja de f0 a f1 y tiembla, como un quejido.
function voz(f0, f1, dur, vol = 0.22, temblor = 14, t = 0) {
  const a = ctx.currentTime + t;
  const o = ctx.createOscillator();
  const vibra = ctx.createOscillator();
  const fuerza = ctx.createGain();
  const filtro = ctx.createBiquadFilter();
  const g = ctx.createGain();
  o.type = 'square';
  o.frequency.setValueAtTime(f0, a);
  o.frequency.exponentialRampToValueAtTime(f1, a + dur);
  vibra.frequency.value = temblor; // cuántas veces por segundo tiembla
  fuerza.gain.value = f0 * 0.08;
  vibra.connect(fuerza).connect(o.frequency);
  filtro.type = 'lowpass';
  filtro.frequency.setValueAtTime(1300, a);
  filtro.frequency.exponentialRampToValueAtTime(350, a + dur); // la boca que se cierra: "uaauh"
  g.gain.setValueAtTime(0.001, a);
  g.gain.exponentialRampToValueAtTime(vol, a + 0.03);
  g.gain.exponentialRampToValueAtTime(0.001, a + dur);
  o.connect(filtro).connect(g).connect(salida);
  o.start(a);
  vibra.start(a);
  o.stop(a + dur + 0.02);
  vibra.stop(a + dur + 0.02);
}

// Cada quejido sale un poquito más agudo o más grave, para que no suene repetido.
const azar = () => 0.85 + Math.random() * 0.35;

// Una pisada: un golpecito grave y corto, alternando pie izquierdo y derecho.
let pie = 0;
function pisada(agudo) {
  const k = agudo * (++pie % 2 ? 1 : 0.85);
  tono(150 * k, 55 * k, 0.07, 0.32, 'sine'); // el "toc" del zapato
  ruido(0.018, 0.05, 500 * k, 250); // el roce, muy bajito
}

const notas = (lista, dur, vol, tipo) => lista.forEach((f, i) => tono(f, f, dur, vol, tipo, i * dur * 0.9));

const EFECTOS = {
  paso: () => pisada(1),
  escalon: () => pisada(1.35), // en las escaleras, un poquito más agudo
  salto: () => tono(240, 620, 0.16, 0.12),
  punio: () => ruido(0.09, 0.2, 1500, 500, 0, 'bandpass'),
  espada: () => ruido(0.16, 0.3, 900, 5000, 0, 'bandpass'),
  golpe: () => { tono(180, 60, 0.12, 0.3, 'square'); ruido(0.1, 0.3, 1200, 300); },
  quejido: () => { const k = azar(); voz(230 * k, 140 * k, 0.22); },
  zombiMuere: () => { const k = azar(); voz(260 * k, 60 * k, 0.55, 0.26, 9); },
  ratonMuere: () => { tono(1500, 2400, 0.07, 0.15); tono(1900, 700, 0.14, 0.12, 'square', 0.07); },
  jefeMuere: () => { voz(150, 35, 1.4, 0.4, 7); ruido(0.6, 0.15, 300, 80, 0.3); },
  dano: () => voz(520, 260, 0.18, 0.22, 25), // el "¡auch!" de ustedes
  quemado: () => ruido(0.35, 0.25, 4000, 900, 0, 'highpass'),
  caida: () => notas([392, 330, 262, 196], 0.22, 0.2, 'square'),
  recoger: () => notas([660, 880, 1320], 0.09, 0.16, 'square'),
  aviso: () => notas([740, 988], 0.08, 0.1, 'triangle'),
  bip: () => notas([1200, 1600], 0.09, 0.14, 'square'),
  reja: () => { ruido(1.6, 0.25, 300, 700, 0, 'bandpass'); tono(70, 110, 1.6, 0.12, 'sawtooth'); },
  alarma: () => [0, 0.5, 1, 1.5].forEach((t) => { tono(600, 900, 0.25, 0.18, 'square', t); tono(900, 600, 0.25, 0.18, 'square', t + 0.25); }),
  desvanecer: () => tono(700, 180, 0.3, 0.12, 'sine'),
  sms: () => [0, 0.25].forEach((t) => { tono(1568, 1568, 0.08, 0.15, 'square', t); tono(2093, 2093, 0.08, 0.15, 'square', t + 0.09); }),
  voz: () => tono(500, 620, 0.06, 0.12, 'triangle'),
  beso: () => { tono(900, 2000, 0.1, 0.2, 'sine'); tono(1100, 2400, 0.12, 0.2, 'sine', 0.14); },
  victoria: () => notas([523, 659, 784, 1047, 784, 1047], 0.15, 0.18, 'square'),
  noticia: () => notas([784, 784, 1047], 0.12, 0.14, 'square'),
  estatica: () => ruido(1.5, 0.25, 6000, 2000, 0, 'highpass'),
  tapa: () => { ruido(0.7, 0.3, 500, 1400, 0, 'bandpass'); tono(150, 90, 0.5, 0.2, 'triangle'); },
  puerta: () => { ruido(0.12, 0.35, 500, 150); tono(110, 60, 0.15, 0.3, 'triangle'); },
  motorEnciende: () => { tono(90, 180, 0.25, 0.2, 'triangle'); tono(120, 320, 0.45, 0.2, 'triangle', 0.25); }, // "brum brum"
  atropello: () => { ruido(0.22, 0.45, 600, 120); tono(130, 40, 0.25, 0.35, 'square'); },
  choque: () => { ruido(0.5, 0.5, 3000, 200); tono(90, 35, 0.4, 0.35, 'sawtooth'); },
  bocina: () => { tono(392, 392, 0.55, 0.16, 'square'); tono(494, 494, 0.55, 0.16, 'square'); },
  lanzar: () => ruido(0.3, 0.2, 500, 2500, 0, 'bandpass'),
  explosion: () => { ruido(1, 0.7, 2500, 60); tono(110, 25, 0.8, 0.45, 'sine'); },
  interruptor: () => { tono(1800, 1800, 0.03, 0.2); tono(900, 900, 0.03, 0.2, 'square', 0.05); },
  vacio: () => tono(160, 120, 0.12, 0.2),
  disparo: () => { tono(260, 45, 0.09, 0.55, 'sine'); tono(140, 50, 0.07, 0.18, 'square'); ruido(0.03, 0.2, 900, 300); }, // "pum"
  tirolesa: () => { tono(520, 900, 2.2, 0.07, 'sine'); tono(900, 420, 2.6, 0.07, 'sine', 2.2); }, // silbido del cable
  mordisco: () => { ruido(0.035, 0.09, 2600, 1400, 0, 'bandpass'); ruido(0.04, 0.07, 1900, 900, 0.07, 'bandpass'); }, // "cronch"
  gaseosa: () => { ruido(0.9, 0.09, 2500, 5200, 0, 'bandpass'); [0.1, 0.3, 0.5, 0.7].forEach((t, i) => tono(300 + i * 90, 600 + i * 120, 0.08, 0.1, 'sine', t)); },
  vibra: () => [0, 0.3].forEach((t) => tono(95, 85, 0.2, 0.22, 'sawtooth', t)), // el celular vibrando
  gigante: () => { voz(120, 55, 1.1, 0.45, 8); voz(90, 45, 0.9, 0.3, 11, 0.1); },
};

export function sonar(nombre, separacion = 40) {
  const a = audio();
  if (!a || a.state !== 'running' || !EFECTOS[nombre]) return;
  const ahora = performance.now();
  if (ahora - (ultimo[nombre] || 0) < separacion) return;
  ultimo[nombre] = ahora;
  EFECTOS[nombre]();
}

// Música de ascensor: un piano suave tocando el Canon de Pachelbel (clásico, libre).
// Devuelve una función para apagarla.
export function musicaAscensor() {
  if (!ctx) return () => {};
  const volumen = ctx.createGain();
  volumen.gain.value = 0.9;
  volumen.connect(salida);
  // Una tecla de piano: empieza fuerte y se va apagando (con un armónico que le da brillo).
  const tecla = (hz, t, dur, vol) => {
    for (const [veces, fuerza] of [[1, 1], [2, 0.25]]) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = hz * veces;
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(vol * fuerza, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(volumen);
      o.start(t);
      o.stop(t + dur);
    }
  };
  // Cada acorde: el bajo, sus tres notas y la nota de la melodía (en Hz).
  const acordes = [
    [146.8, [293.7, 370.0, 440.0], 740.0], // Re
    [110.0, [277.2, 329.6, 440.0], 659.3], // La
    [123.5, [293.7, 370.0, 493.9], 587.3], // Si menor
    [92.5, [277.2, 370.0, 440.0], 554.4], // Fa# menor
    [98.0, [293.7, 392.0, 493.9], 493.9], // Sol
    [146.8, [293.7, 370.0, 440.0], 440.0], // Re
    [98.0, [293.7, 392.0, 493.9], 493.9], // Sol
    [110.0, [277.2, 329.6, 440.0], 554.4], // La
  ];
  const paso = 0.48; // segundos entre nota y nota (más grande = más lenta)
  let n = 0;
  let cuando = ctx.currentTime + 0.1;
  const programar = () => {
    while (cuando < ctx.currentTime + 1) {
      const [bajo, notasAcorde, melodia] = acordes[n % acordes.length];
      tecla(bajo, cuando, paso * 4, 0.16);
      tecla(melodia, cuando, paso * 4, 0.14);
      [0, 1, 2, 1].forEach((i, k) => tecla(notasAcorde[i], cuando + k * paso, paso * 2.5, 0.09));
      cuando += paso * 4;
      n++;
    }
  };
  programar();
  const reloj = setInterval(programar, 300);
  return () => {
    clearInterval(reloj);
    volumen.gain.setTargetAtTime(0, ctx.currentTime, 0.3); // se apaga suavecito
  };
}

// Música dramática de noticiero (compuesta para el juego, en Re menor): un pulso de bajo que
// no para, timbales, acordes de "trompetas" y un tema corto. Devuelve una función para
// apagarla, o null si el navegador todavía no deja sonar.
export function musicaNoticiero() {
  if (!ctx || ctx.state !== 'running') return null;
  const volumen = ctx.createGain();
  volumen.gain.value = 0.55; // más bajita que los efectos, para que se pueda leer tranquilo
  volumen.connect(salida);

  // Una nota de un instrumento. `brillo` es hasta qué frecuencia deja pasar el filtro.
  const nota = (hz, t, dur, vol, brillo, tipo = 'sawtooth') => {
    const o = ctx.createOscillator();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    o.type = tipo;
    o.frequency.value = hz;
    f.type = 'lowpass';
    f.frequency.value = brillo;
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(f).connect(g).connect(volumen);
    o.start(t);
    o.stop(t + dur + 0.02);
  };
  // El timbal: un golpe grave que cae.
  const timbal = (t, vol) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.3);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    o.connect(g).connect(volumen);
    o.start(t);
    o.stop(t + 0.42);
  };

  // Cada compás: la nota del bajo, el acorde de trompetas y el tema (en Hz; 0 = silencio).
  const compases = [
    [73.4, [293.7, 349.2, 440.0], [587.3, 0, 587.3, 587.3, 698.5, 0, 659.3, 0]], // Re menor
    [73.4, [293.7, 349.2, 440.0], [587.3, 0, 587.3, 587.3, 880.0, 0, 0, 0]],
    [58.3, [233.1, 293.7, 349.2], [698.5, 0, 698.5, 698.5, 932.3, 0, 880.0, 0]], // Si bemol
    [55.0, [220.0, 277.2, 329.6], [659.3, 0, 659.3, 0, 554.4, 659.3, 880.0, 0]], // La (la tensión)
  ];
  const corchea = 60 / 132 / 2; // 132 pulsos por minuto
  let n = 0;
  let cuando = ctx.currentTime + 0.05;
  const programar = () => {
    while (cuando < ctx.currentTime + 1) {
      const [bajo, acorde, tema] = compases[n % compases.length];
      for (let i = 0; i < 8; i++) {
        const t = cuando + i * corchea;
        nota(bajo * (i % 4 === 3 ? 2 : 1), t, corchea * 0.8, 0.2, 500); // el pulso
        nota(2400, t, 0.02, i % 2 ? 0.012 : 0.025, 6000, 'square'); // el "tic-tac" de urgencia
        if (tema[i]) nota(tema[i], t, corchea * 0.95, 0.07, 2600, 'square');
      }
      for (const [i, largo] of [[0, 2.5], [3, 1], [6, 1.5]]) {
        for (const hz of acorde) nota(hz, cuando + i * corchea, corchea * largo, 0.06, 1500);
      }
      timbal(cuando, 0.5);
      timbal(cuando + 3 * corchea, 0.3);
      if (n % compases.length === 3) [5, 6, 6.5, 7, 7.5].forEach((i) => timbal(cuando + i * corchea, 0.28)); // redoble
      cuando += 8 * corchea;
      n++;
    }
  };
  programar();
  const reloj = setInterval(programar, 300);
  return () => {
    clearInterval(reloj);
    volumen.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
  };
}
