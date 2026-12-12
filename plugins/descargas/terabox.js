// Zyrix Bot © Axelix09
import { tarjeta, cursiva } from '../../src/ui.js'
import { lux } from '../../src/scrapers/_lux.js'
import { extraerUrl } from './_descarga.js'

export default {
  nombres: ['terabox', 'tb'],
  reaccion: '📦',
  categoria: 'descargas',
  descripcion: 'obtené los archivos de un enlace de Terabox',
  uso: 'terabox <enlace>',
  espera: 20,
  ejecutar: async (m) => {
    const url = extraerUrl(m)
    if (!url) return m.reply('Uso: terabox https://terabox.com/s/...')
    await m.react('⏳').catch(() => {})
    try {
      const d = await lux('/api/terabox', { url })
      const archivos = Array.isArray(d?.files) ? d.files : []
      if (!archivos.length && !d?.download) {
        await m.react('❌').catch(() => {})
        return m.reply('No encontré archivos en ese enlace.')
      }
      const lineas = archivos.slice(0, 10).map((f, i) => `${i + 1}. ${f.name || 'archivo'}${f.size ? ` (${f.size})` : ''}`)
      const descarga = d.download || archivos[0]?.download || archivos[0]?.url
      await m.react('✅').catch(() => {})
      await m.reply(tarjeta(`Terabox · ${d.title || 'archivos'}`, [
        d.totalSize ? `📦 Tamaño total: ${d.totalSize}` : null,
        d.totalFiles ? `📄 Archivos: ${d.totalFiles}` : null,
        ...lineas,
        descarga ? `🔗 ${descarga}` : null,
        cursiva('Si hay más archivos, descargalos desde el enlace.')
      ].filter(Boolean)))
    } catch (e) {
      await m.react('❌').catch(() => {})
      return m.reply(`No pude obtener los archivos. ${e?.message || ''}`.slice(0, 200))
    }
  }
}
