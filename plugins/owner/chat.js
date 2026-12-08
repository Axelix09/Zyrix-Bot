// Zyrix Bot © Axelix09
import { sock } from '../../src/contexto.js'
import { OWNER } from './_avanzado.js'

const SEGUNDO = 1000
const UNIDADES = { s: SEGUNDO, m: 60 * SEGUNDO, h: 3600 * SEGUNDO, d: 86400 * SEGUNDO, w: 7 * 86400 * SEGUNDO }
const TROZO = /^(\d{1,4})\s*(s|m|h|d|w)$/i
const SIEMPRE = new Set(['siempre', 'infinito', 'forever', 'always'])
const MAXIMO = 365 * 86400 * SEGUNDO

const duracionDe = (texto) => {
  if (!texto) return undefined
  const limpio = texto.toLowerCase()
  if (SIEMPRE.has(limpio)) return null
  const partes = TROZO.exec(limpio)
  if (!partes) return undefined
  const ms = Number(partes[1]) * UNIDADES[partes[2].toLowerCase()]
  return ms > 0 ? Math.min(ms, MAXIMO) : undefined
}

const textoDe = (ms) => {
  if (ms % (86400 * SEGUNDO) === 0) return `${ms / (86400 * SEGUNDO)}d`
  if (ms % (3600 * SEGUNDO) === 0) return `${ms / (3600 * SEGUNDO)}h`
  if (ms % (60 * SEGUNDO) === 0) return `${ms / (60 * SEGUNDO)}m`
  return `${Math.round(ms / SEGUNDO)}s`
}

const ACCIONES = {
  fijar: { cambio: () => ({ pin: true }), texto: () => '📌 Chat fijado' },
  desfijar: { cambio: () => ({ pin: false }), texto: () => '📌 Chat desfijado' },
  archivar: { cambio: () => ({ archive: true }), texto: () => '📥 Chat archivado' },
  desarchivar: { cambio: () => ({ archive: false }), texto: () => '📤 Chat desarchivado' },
  silenciar: {
    cambio: (espera) => ({ mute: espera === null ? true : Math.floor((Date.now() + espera) / 1000) }),
    texto: (espera) => (espera === null ? '🔕 Chat silenciado para siempre' : `🔕 Chat silenciado por ${textoDe(espera)}`)
  },
  liberar: { cambio: () => ({ mute: null }), texto: () => '🔔 Chat sin silencio' },
  leido: { cambio: () => ({ markRead: true }), texto: () => '👁️ Chat marcado como leído' },
  noleido: { cambio: () => ({ markRead: false }), texto: () => '🔵 Chat marcado como no leído' }
}

const destino = (m, crudo) => {
  if (!crudo) return m.chat
  const dentro = /^to\[(.+)\]$/.exec(crudo)
  if (dentro) return dentro[1].trim()
  if (crudo.includes('@')) return crudo
  const digitos = crudo.replace(/\D/g, '')
  return digitos ? `${digitos}@s.whatsapp.net` : null
}

export default {
  nombres: ['chat', 'buzon'],
  reaccion: '🗂️',
  ...OWNER,
  descripcion: 'fija, archiva, silencia o marca como leído un chat de la cuenta del bot',
  uso: 'chat <fijar|desfijar|archivar|desarchivar|silenciar [8h|1d|1w|siempre]|liberar|leido|noleido> [chat]',
  ejecutar: async (m) => {
    const accion = String(m.args[0] || '').toLowerCase()
    const hacer = ACCIONES[accion]
    if (!hacer) {
      return m.reply(`Uso: chat <${Object.keys(ACCIONES).join('|')}> [to[…]]\n> Sin chat, uso este mismo.`)
    }
    let espera = null
    let hayEspera = false
    const piezas = []
    for (const bruto of m.args.slice(1)) {
      const pieza = String(bruto ?? '').trim()
      if (!pieza) continue
      const duracion = duracionDe(pieza)
      if (duracion !== undefined) {
        if (hayEspera) return m.reply('Pasá una sola duración, por ejemplo 8h o 1d.')
        espera = duracion
        hayEspera = true
        continue
      }
      piezas.push(pieza)
    }
    if (hayEspera && accion !== 'silenciar') {
      return m.reply('La duración solo sirve con la acción silenciar.')
    }
    const jid = destino(m, piezas[0])
    if (!jid) return m.reply('Ese chat no me sirve: pasá un número o un jid.')
    try {
      await sock.chatModify(hacer.cambio(espera), jid)
      return m.reply(`${hacer.texto(espera)}: ${jid}`)
    } catch (error) {
      return m.reply(`❌ No pude cambiarlo: ${error?.message || error}`)
    }
  }
}
