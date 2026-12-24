// Cuadro de texto abajo, como en el primer nivel: nombre, frase y "▼ Enter". La escena
// se sigue viendo detrás.
import { sonar } from './sonidos.js';

const W = 400;
const H = 225;
const ARRIBA = H - 44; // borde de arriba del cuadro
const DEMO = new URLSearchParams(window.location.search).has('demo');
const NOMBRES = { soto: 'Soto', mariana: 'Mariana', camilo: 'Camilo', ambos: 'Camilo y Mariana' };

export function crearCharla(escena) {
  const marco = escena.add.graphics();
  const estilo = (color, tam) => ({ fontFamily: 'monospace', fontSize: `${tam}px`, color, resolution: 3 });
  const nombre = escena.add.text(14, ARRIBA + 3, '', estilo('#ffd54a', 9));
  const texto = escena.add.text(14, ARRIBA + 14, '', { ...estilo('#ffffff', 9), wordWrap: { width: W - 60 }, lineSpacing: 1 });
  const pista = escena.add.text(W - 14, H - 14, '▼ Enter', estilo('#aaaaaa', 8)).setOrigin(1, 0);
  // Por encima de todo, hasta de la oscuridad del apagón.
  const caja = escena.add.container(0, 0, [marco, nombre, texto, pista]).setDepth(960).setVisible(false);

  let esperando = null;
  const seguir = () => {
    const despues = esperando?.despues;
    esperando = null;
    if (despues) despues();
  };
  const tecla = (e) => {
    if (!e.repeat && esperando && escena.time.now > esperando.desde) seguir();
  };
  const soltar = () => escena.input.keyboard.off('keydown-ENTER', tecla).off('keydown-SPACE', tecla);
  escena.input.keyboard.on('keydown-ENTER', tecla).on('keydown-SPACE', tecla);
  escena.events.once('shutdown', soltar);

  return {
    get esperando() {
      return !!esperando;
    },
    seguir,
    // Muestra una frase y llama a `despues` cuando se pasa a la siguiente.
    decir(quien, frase, despues) {
      caja.setVisible(true);
      nombre.setText(NOMBRES[quien]);
      texto.setText(frase);
      // El cuadro crece hacia arriba si la frase es larga.
      const alto = Math.max(40, Math.ceil(texto.height) + 18);
      const arriba = H - 4 - alto;
      marco.clear().fillStyle(0x000000, 0.9).fillRect(8, arriba, W - 16, alto);
      marco.lineStyle(1, 0xffffff, 1).strokeRect(8, arriba, W - 16, alto);
      nombre.setY(arriba + 3);
      texto.setY(arriba + 14);
      sonar('voz');
      const mia = (esperando = { despues, desde: escena.time.now + 300 });
      if (DEMO) escena.time.delayedCall(2000, () => esperando === mia && seguir());
    },
    cerrar() {
      soltar();
      caja.destroy();
      esperando = null;
    },
  };
}
