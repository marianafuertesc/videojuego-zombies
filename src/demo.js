// Modo demostración (?nivel=3&demo): la computadora juega por los dos para poder mirar.
// Devuelve qué "teclas" tendría presionadas: hacia dónde girar y si está disparando.

const CARRILES = [-0.66, 0, 0.66];

export function jugarSolo(escena, { velocidad, choque }) {
  const ahora = escena.time.now;
  // Cuántos segundos faltan para que cada cosa llegue al carro.
  const falta = (c) => (c.z - choque) / (velocidad + (c.propia || 0));
  const delante = escena.cosas.filter((c) => c.z > choque - 1);

  // El conductor: para cada carril calcula dónde estaría el carro cuando llegue cada
  // obstáculo, y escoge el carril donde no choca (o donde choca más tarde).
  const peligro = (carril) => {
    let total = Math.abs(carril - escena.lado) * 0.3; // no moverse porque sí
    for (const c of delante) {
      const t = Math.max(0, falta(c));
      if (t > 3) continue;
      const paso = Math.min(Math.abs(carril - escena.lado), 1.5 * t); // 1.5 = lo rápido que gira
      const donde = escena.lado + Math.sign(carril - escena.lado) * paso;
      const lejos = Math.abs(c.u - donde);
      if (c.tipo === 'obstaculo' && lejos < 0.54) total += 30 / (t + 0.2);
      if (c.tipo === 'zombi' && lejos < 0.4) total += 0.5;
    }
    return total;
  };
  const meta = CARRILES.reduce((mejor, c) => (peligro(c) < peligro(mejor) ? c : mejor));
  const giro = Math.abs(meta - escena.lado) < 0.04 ? 0 : Math.sign(meta - escena.lado);

  // El artillero: dispara a los gigantes y a los zombis que se acercan.
  const fuego = delante.some((c) => (c.tipo === 'gigante' && c.z < 75) || (c.tipo === 'zombi' && c.z < 40));

  // Los botones del tablero.
  const zombis = delante.filter((c) => c.tipo === 'zombi' && c.z > 25 && c.z < 70);
  if (zombis.length >= 3 && escena.granadas > 0 && ahora > escena.espera.granada) escena.pulsar('granada');
  else if (zombis.length >= 2 && ahora > escena.espera.pito + 4000) escena.pulsar('pito');
  if (!escena.luces && escena.recorrido > escena.meta * 0.55) escena.pulsar('luces');

  return { giro, fuego };
}
