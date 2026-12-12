// Zyrix Bot © Axelix09
import { lux } from '../../src/scrapers/_lux.js'

export default {
  nombres: ['stickersearch', 'stickers', 'sticksearch'],
  reaccion: '🏷️',
  categoria: 'multimedia',
  descripcion: 'buscá stickers',
  uso: 'stickersearch <texto>',
  espera: 12,
  ejecutar: async (m) => {
    const texto = (m.argText || '').trim()
    if (!texto) return m.reply('Uso: stickersearch <texto>')
    await m.react('⏳').catch(() => {})
    try {
      const items = await lux('/api/search/sticker', { text: texto, limit: 8 })
      const lista = Array.isArray(items) ? items : (items?.results || [])
      if (!lista.length) {
        await m.react('❌').catch(() => {})
        return m.reply('No encontré stickers.')
      }
      await m.react('✅').catch(() => {})
      const lineas = lista.slice(0, 8).map((x, i) => `${i + 1}. ${x.title || x.name || 'sticker'}${x.url ? ` · ${x.url}` : ''}`)
      await m.reply(`🏷️ Stickers · ${texto}\n` + lineas.join('\n'))
    } catch (e) {
      await m.react('❌').catch(() => {})
      return m.reply(`No pude buscar stickers. ${e?.message || ''}`.slice(0, 200))
    }
  }
}
