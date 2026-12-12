// Zyrix Bot © Axelix09
import { lux } from '../../src/scrapers/_lux.js'

export default {
  nombres: ['freeai', 'chatgpt', 'gpt'],
  reaccion: '🤖',
  categoria: 'utilidad',
  descripcion: 'preguntale a la IA (modelo gratuito)',
  uso: 'freeai <pregunta>',
  espera: 20,
  ejecutar: async (m) => {
    const texto = (m.argText || m.getQuoted?.()?.text || '').trim()
    if (!texto) return m.reply('Uso: freeai <pregunta>')
    if (texto.length > 2000) return m.reply('Muy largo, máximo 2000 caracteres.')
    await m.react('⏳').catch(() => {})
    try {
      const d = await lux('/api/ai/chatgpt', { query: texto })
      const respuesta = d?.response || d?.answer || d?.text || d?.result || (typeof d === 'string' ? d : null)
      if (!respuesta) {
        await m.react('❌').catch(() => {})
        return m.reply('La IA no respondió ahora. Probá de nuevo en un momento.')
      }
      await m.react('✅').catch(() => {})
      await m.reply(String(respuesta).trim().slice(0, 3500))
    } catch (e) {
      await m.react('❌').catch(() => {})
      return m.reply(`La IA no respondió ahora. ${e?.message || ''}`.slice(0, 200))
    }
  }
}
