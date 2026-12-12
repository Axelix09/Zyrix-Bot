// Zyrix Bot © Axelix09
import { lux } from '../../src/scrapers/_lux.js'

export default {
  nombres: ['tiktoksearch', 'ttsearch'],
  reaccion: '🎵',
  categoria: 'descargas',
  descripcion: 'buscá videos en TikTok',
  uso: 'tiktoksearch <búsqueda>',
  espera: 12,
  ejecutar: async (m) => {
    const consulta = (m.argText || '').trim()
    if (!consulta) return m.reply('Uso: tiktoksearch <búsqueda>')
    await m.react('⏳').catch(() => {})
    try {
      const items = await lux('/api/search/tiktok', { query: consulta, limit: 8 })
      const lista = Array.isArray(items) ? items : (items?.results || [])
      if (!lista.length) {
        await m.react('❌').catch(() => {})
        return m.reply('No encontré videos en TikTok.')
      }
      await m.react('✅').catch(() => {})
      const lineas = lista.slice(0, 8).map((x, i) => `${i + 1}. ${x.title || x.description || 'video'}\n> 👤 ${x.author || x.uploader || 'TikTok'}${x.url ? `\n> 🔗 ${x.url}` : ''}`)
      await m.reply(`🎵 TikTok · ${consulta}\n\n` + lineas.join('\n\n'))
    } catch (e) {
      await m.react('❌').catch(() => {})
      return m.reply(`No pude buscar en TikTok. ${e?.message || ''}`.slice(0, 200))
    }
  }
}
