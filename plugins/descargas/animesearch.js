// Zyrix Bot © Axelix09
import { PLATAFORMAS, ficha } from './_ficha.js'
import { enviarImagenTexto } from './_medios.js'
import { lux } from '../../src/scrapers/_lux.js'

const P = { icono: '🌸', nombre: 'Anime' }

export default {
  nombres: ['animesearch', 'animeimg', 'animepic'],
  reaccion: '🌸',
  categoria: 'descargas',
  descripcion: 'buscá imágenes de anime',
  uso: 'animesearch <nombre>',
  espera: 12,
  ejecutar: async (m) => {
    const consulta = (m.argText || '').trim()
    if (!consulta) return m.reply('Uso: animesearch <nombre>')
    await m.react('⏳').catch(() => {})
    try {
      const items = await lux('/api/search/anime', { query: consulta, limit: 8 })
      const lista = Array.isArray(items) ? items : (items?.results || [])
      if (!lista.length) {
        await m.react('❌').catch(() => {})
        return m.reply('No encontré imágenes de anime.')
      }
      const lineas = lista.slice(0, 8).map((x, i) => `${i + 1}. ${x.title || x.name || 'imagen'}`)
      await m.react('✅').catch(() => {})
      const foto = lista[0]?.image || lista[0]?.url || lista[0]?.thumb
      const texto = ficha({ plataforma: P, tipo: `resultados para «${consulta.slice(0, 30)}»`, detalles: lineas })
      if (foto) return enviarImagenTexto(m, foto, texto)
      return m.reply(texto)
    } catch (e) {
      await m.react('❌').catch(() => {})
      return m.reply(`No pude buscar anime. ${e?.message || ''}`.slice(0, 200))
    }
  }
}
