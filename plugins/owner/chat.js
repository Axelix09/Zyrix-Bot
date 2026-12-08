// Zyrix Bot © Axelix09
import { sock } from '../../src/contexto.js'
import { OWNER } from './_avanzado.js'

const ACCIONES = {
  fijar: { cambio: { pin: true }, texto: '📌 Chat fijado' },
  desfijar: { cambio: { pin: false }, texto: '📌 Chat desfijado' },
  archivar: { cambio: { archive: true }, texto: '📥 Chat archivado' },
  desarchivar: { cambio: { archive: false }, texto: '📤 Chat desarchivado' },
  silenciar: { cambio: { mute: true }, texto: '🔕 Chat silenciado para siempre' },
  liberar: { cambio: { mute: null }, texto: '🔔 Chat sin silencio' },
  leido: { cambio: { markRead: true }, texto: '👁️ Chat marcado como leído' },
  noleido: { cambio: { markRead: false }, texto: '🔵 Chat marcado como no leído' }
}

const destino = (m) => {
  const crudo = (m.args[1] || '').trim()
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
  uso: 'chat <fijar|desfijar|archivar|desarchivar|silenciar|liberar|leido|noleido> [chat]',
  ejecutar: async (m) => {
    const accion = String(m.args[0] || '').toLowerCase()
    const hacer = ACCIONES[accion]
    if (!hacer) {
      return m.reply(`Uso: chat <${Object.keys(ACCIONES).join('|')}> [to[…]]\n> Sin chat, uso este mismo.`)
    }
    const jid = destino(m)
    if (!jid) return m.reply('Ese chat no me sirve: pasá un número o un jid.')
    try {
      await sock.chatModify(hacer.cambio, jid)
      return m.reply(`${hacer.texto}: ${jid}`)
    } catch (error) {
      return m.reply(`❌ No pude cambiarlo: ${error?.message || error}`)
    }
  }
}
