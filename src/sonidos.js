// Todos los efectos de sonido del juego. No hay archivos de audio: cada sonido se
// "fabrica" con la tarjeta de sonido (Web Audio), como en las consolas antiguas.
// Para usar uno: sonar('salto'). La tecla M apaga y prende el sonido.

let ctx = null;
let salida = null;
let ruidoBase = null;
let silencio = false;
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
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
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

const notas = (lista, dur, vol, tipo) => lista.forEach((f, i) => tono(f, f, dur, vol, tipo, i * dur * 0.9));

const EFECTOS = {
  paso: () => ruido(0.07, 0.22, 700, 250),
  escalon: () => tono(220, 160, 0.06, 0.12, 'triangle'),
  salto: () => tono(240, 620, 0.16, 0.12),
  punio: () => ruido(0.09, 0.2, 1500, 500, 0, 'bandpass'),
  espada: () => ruido(0.16, 0.3, 900, 5000, 0, 'bandpass'),
  golpe: () => { tono(180, 60, 0.12, 0.3, 'square'); ruido(0.1, 0.3, 1200, 300); },
  zombiMuere: () => { tono(170, 45, 0.45, 0.22, 'sawtooth'); ruido(0.25, 0.2, 800, 150); },
  ratonMuere: () => { tono(1500, 2400, 0.07, 0.15); tono(1900, 700, 0.14, 0.12, 'square', 0.07); },
  jefeMuere: () => { tono(140, 25, 1.2, 0.35, 'sawtooth'); ruido(1, 0.3, 900, 80); },
  dano: () => { tono(320, 110, 0.22, 0.25, 'sawtooth'); },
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
  motorEnciende: () => { tono(40, 130, 0.9, 0.3, 'sawtooth'); ruido(0.9, 0.2, 200, 600); },
  atropello: () => { ruido(0.22, 0.45, 600, 120); tono(130, 40, 0.25, 0.35, 'square'); },
  choque: () => { ruido(0.5, 0.5, 3000, 200); tono(90, 35, 0.4, 0.35, 'sawtooth'); },
  bocina: () => { tono(392, 392, 0.55, 0.16, 'square'); tono(494, 494, 0.55, 0.16, 'square'); },
  lanzar: () => ruido(0.3, 0.2, 500, 2500, 0, 'bandpass'),
  explosion: () => { ruido(1, 0.7, 2500, 60); tono(110, 25, 0.8, 0.45, 'sine'); },
  interruptor: () => { tono(1800, 1800, 0.03, 0.2); tono(900, 900, 0.03, 0.2, 'square', 0.05); },
  vacio: () => tono(160, 120, 0.12, 0.2),
  disparo: () => { ruido(0.07, 0.3, 3000, 400); tono(170, 60, 0.06, 0.2); },
  gigante: () => { tono(90, 45, 0.9, 0.4, 'sawtooth'); ruido(0.7, 0.2, 400, 120); },
};

export function sonar(nombre, separacion = 40) {
  const a = audio();
  if (!a || a.state !== 'running' || !EFECTOS[nombre]) return;
  const ahora = performance.now();
  if (ahora - (ultimo[nombre] || 0) < separacion) return;
  ultimo[nombre] = ahora;
  EFECTOS[nombre]();
}

// El motor del carro: un zumbido continuo. Devuelve cómo cambiarle el tono y apagarlo.
export function motor() {
  const a = audio();
  if (!a) return { apagar() {} };
  const o = a.createOscillator();
  const f = a.createBiquadFilter();
  const g = a.createGain();
  o.type = 'sawtooth';
  o.frequency.value = 55;
  f.type = 'lowpass';
  f.frequency.value = 260;
  g.gain.value = 0.16;
  o.connect(f).connect(g).connect(salida);
  o.start();
  return {
    tono: (hz) => o.frequency.setTargetAtTime(hz, a.currentTime, 0.1),
    apagar() {
      g.gain.setTargetAtTime(0, a.currentTime, 0.1);
      o.stop(a.currentTime + 0.5);
    },
  };
}
