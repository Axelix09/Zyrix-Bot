// Zyrix Bot © Axelix09
import { lux } from '../../src/scrapers/_lux.js'

export default {
  nombres: ['lyrics', 'letra', 'songtext'],
  reaccion: '🎵',
  categoria: 'utilidad',
  descripcion: 'buscá la letra de una canción',
  uso: 'lyrics <canción o artista>',
  espera: 12,
  ejecutar: async (m) => {
    const consulta = (m.argText || m.getQuoted?.()?.text || '').trim()
    if (!consulta) return m.reply('Uso: lyrics <canción o artista>')
    await m.react('⏳').catch(() => {})
    try {
      const items = await lux('/api/tools/lyrics', { query: consulta })
      const lista = Array.isArray(items) ? items : [items]
      const found = lista.find((x) => x?.lyrics) || lista[0]
      if (!found?.lyrics) {
        await m.react('❌').catch(() => {})
        return m.reply('No encontré la letra. Probá con otro nombre.')
      }
      const titulo = found.title || consulta
      const artista = found.artist || ''
      const texto = `🎵 ${titulo}${artista ? ` — ${artista}` : ''}\n\n${String(found.lyrics).slice(0, 3500)}`
      await m.react('✅').catch(() => {})
      await m.reply(texto)
    } catch (e) {
      await m.react('❌').catch(() => {})
      return m.reply(`No pude traer la letra. ${e?.message || ''}`.slice(0, 200))
    }
  }
}
