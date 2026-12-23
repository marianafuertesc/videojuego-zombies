// El botón de pausa (arriba a la derecha, o la tecla P). Sirve para todos los niveles:
// congela las escenas que estén corriendo y apaga el sonido hasta que le den continuar.
import { pausarSonido } from './sonidos.js';

export function ponerPausa(juego) {
  const boton = document.createElement('button');
  const cortina = document.createElement('div');
  boton.id = 'pausa';
  cortina.id = 'cortina-pausa';
  document.body.append(cortina, boton);
  let detenidas = null; // las escenas que detuvimos (null = no está en pausa)

  const pintar = () => {
    boton.textContent = detenidas ? '▶' : '❚❚'; // los dos palitos
    boton.title = detenidas ? 'Continuar (P)' : 'Pausa (P)';
    cortina.textContent = 'PAUSA';
    cortina.style.display = detenidas ? 'flex' : 'none';
  };
  const cambiar = () => {
    if (detenidas) {
      for (const escena of detenidas) escena.scene.resume();
      detenidas = null;
    } else {
      detenidas = juego.scene.getScenes(true);
      for (const escena of detenidas) escena.scene.pause();
    }
    pausarSonido(!!detenidas);
    pintar();
  };

  boton.addEventListener('mousedown', (e) => e.preventDefault()); // que no le quite el teclado al juego
  boton.addEventListener('click', () => {
    cambiar();
    boton.blur();
  });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyP' && !e.repeat) cambiar();
  });
  pintar();
}
