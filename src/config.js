// Números de los dueños del bot, sin el signo +. Ejemplo: ['5491112345678', '5491187654321'].
const duenos = []

// Número del bot (sin el signo +) y enlace del canal de anuncios.
const numero = ''
const canal = ''

export default {
  nombre: 'Zyrix Bot',
  canal,
  numero,
  duenos,
  prefijos: ['%'],
  cooldown: 3,
  zonaHoraria: 'America/Argentina/Buenos_Aires',
  listaInteractiva: true,
  advertenciasMax: 3,
  descargas: { maxMB: 100, maxMinutosAudio: 30, maxMinutosVideo: 15, simultaneas: 3 },
  bienvenida: '👋 ¡Bienvenido/a {usuario} a *{grupo}*! Leé las reglas del grupo.',
  despedida: '🚪 {usuario} dejó el grupo.',
  moneda: { icono: '🪙', singular: 'ZyrixCoin', plural: 'ZyrixCoins' },
  // Estos límites evitan que un juego se dispare en monedas o rondas.
  juegos: { topeDiario: 500, premioSemanal: [300, 150, 75], puntosMinimos: 3, rondasMax: 10 },
}
