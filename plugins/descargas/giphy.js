// Zyrix Bot © Axelix09
import { enviarImagenTexto } from './_medios.js'
import { lux } from '../../src/scrapers/_lux.js'

const P = { icono: '🎞️', nombre: 'Giphy' }

export default {
  nombres: ['giphy'],
  reaccion: '🎞️',
  categoria: 'descargas',
  descripcion: 'buscá GIFs en Giphy',
  uso: 'giphy <búsqueda>',
  espera: 12,
  ejecutar: async (m) => {
    const consulta = (m.argText || '').trim()
    if (!consulta) return m.reply('Uso: giphy <búsqueda>')
    await m.react('⏳').catch(() => {})
    try {
      const items = await lux('/api/search/giphy', { query: consulta, limit: 6 })
      const lista = Array.isArray(items) ? items : (items?.results || [])
      if (!lista.length) {
        await m.react('❌').catch(() => {})
        return m.reply('No encontré GIFs.')
      }
      const foto = lista[0]?.gif || lista[0]?.preview || lista[0]?.image || lista[0]?.mp4
      await m.react('✅').catch(() => {})
      const texto = `🎞️ Giphy · ${consulta}\n` + lista.slice(0, 6).map((x, i) => `${i + 1}. ${x.title || 'GIF'}`).join('\n')
      if (foto) return enviarImagenTexto(m, foto, texto)
      return m.reply(texto)
    } catch (e) {
      await m.react('❌').catch(() => {})
      return m.reply(`No pude buscar GIFs. ${e?.message || ''}`.slice(0, 200))
    }
  }
}
