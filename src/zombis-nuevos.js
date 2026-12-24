// Zombis dibujados por Mariana que salen por todo el juego (cuadros de 48x64).
// Los mismos 7 cuadros de siempre: 0 quieto · 1 a 4 caminar · 5 ataque · 6 golpe. Miran a la izquierda.
// (La arquera y el conductor solo salen en el MIO.)
export const ZOMBIS_DE_MARIANA = ['zombi_pelirroja', 'zombi_cajero', 'zombi_abuelo', 'zombi_calvo', 'zombi_triangulo', 'zombi_rosa'];

// Los que ya están convertidos píxel por píxel: dentro del mismo cuadro miden 38 px de alto
// (los demás, unos 59), así que en cada nivel se amplían más.
export const ZOMBIS_PIXEL_EXACTO = ['zombi_pelirroja', 'zombi_abuelo', 'zombi_arquera', 'zombi_conductor'];

