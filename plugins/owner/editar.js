// Zyrix Bot © Axelix09
import { sock } from '../../src/contexto.js'
import { OWNER } from './_avanzado.js'

export default {
  nombres: ['editar', 'corregir'],
  reaccion: '✏️',
  ...OWNER,
  descripcion: 'edita un mensaje que mandó el bot (respondé a ese mensaje)',
  uso: 'editar <texto nuevo> (respondé a un mensaje del bot)',
  ejecutar: async (m) => {
    const texto = (m.argText || '').trim()
    const key = m.quoted?.key
    if (!texto) return m.reply('Uso: editar <texto nuevo>, respondiendo a un mensaje del bot.')
    if (!key) return m.reply('Respondé al mensaje que querés editar.')
    if (!key.fromMe) return m.reply('Solo puedo editar mensajes que mandé yo.')
    try {
      await sock.sendEdit(m.chat, key, texto)
      return m.reply('✏️ Editado.')
    } catch (error) {
      return m.reply(`❌ No pude editarlo: ${error?.message || error}`)
    }
  }
}
