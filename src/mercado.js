// Zyrix Bot © Axelix09
const TIPOS = [
  {
    clave: 'panico',
    icono: '💥',
    nombre: 'PÁNICO EN EL MERCADO',
    frase: 'Los nervios disparan las apuestas.',
    multiplicador: 2,
    duracion: 3600000,
    peso: 8
  },
  {
    clave: 'fiesta',
    icono: '🎉',
    nombre: 'FIESTA EN EL MERCADO',
    frase: 'Todos ganan, menos la banca.',
    multiplicador: 3,
    duracion: 1800000,
    peso: 2
  }
]

let evento = null

export const eventoMercado = () => (evento && evento.hasta > Date.now() ? evento : null)

export const multiplicadorApuestas = () => eventoMercado()?.multiplicador || 1

export const elegirMercado = () => {
  const total = TIPOS.reduce((suma, tipo) => suma + tipo.peso, 0)
  let r = Math.random() * total
  for (const tipo of TIPOS) {
    r -= tipo.peso
    if (r <= 0) return tipo
  }
  return TIPOS[0]
}

export const iniciarMercado = () => {
  const tipo = elegirMercado()
  const ahora = Date.now()
  evento = { ...tipo, desde: ahora, hasta: ahora + tipo.duracion }
  return evento
}
