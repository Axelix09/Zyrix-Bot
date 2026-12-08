// Zyrix Bot © Axelix09
import { sock } from '../../src/contexto.js'
import { OWNER } from './_avanzado.js'

export default {
  nombres: ['suprimir', 'anular'],
  reaccion: '🗑️',
  ...OWNER,
  descripcion: 'borra para todos un mensaje que mandó el bot',
  uso: 'suprimir (respondé a un mensaje del bot) · suprimir -id <id>',
  ejecutar: async (m) => {
    const posicion = m.args.indexOf('-id')
    const id = posicion !== -1 ? m.args[posicion + 1] : null
    const key = m.quoted?.key || (id ? sock.store?.loadMessage?.(m.chat, id)?.key : null)
    if (!key) return m.reply('Respondé al mensaje del bot o pasá -id <id> después del comando.')
    if (!key.fromMe) return m.reply('Solo puedo borrar mensajes que mandé yo.')
    try {
      await sock.sendDelete(m.chat, key)
      return m.reply('🗑️ Borrado para todos.')
    } catch (error) {
      return m.reply(`❌ No pude borrarlo: ${error?.message || error}`)
    }
  }
}
