const duenos = (process.env.ZYRIX_OWNERS || '5493772455367')
  .split(',')
  .map((x) => x.trim())
  .filter(Boolean)

export default {
  nombre: 'Zyrix Bot',
  canal: 'https://whatsapp.com/channel/0029VbET5srJZg4F7wo3BJ3F',
  numero: '',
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
