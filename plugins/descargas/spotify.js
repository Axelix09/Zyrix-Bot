// Zyrix Bot © Axelix09
import { PLATAFORMAS, ficha } from './_ficha.js'
import { tarea, entradaUrl } from './_descarga.js'
import { enviarAudio, enviarImagenTexto } from './_medios.js'

const P = PLATAFORMAS.spotify

const PATRON = /^https?:\/\/(open\.)?spotify\.com\/(intl-[a-z]{2}\/)?(track|album|playlist)\//i

export default {
  nombres: ['spotify', 'sp'],
  reaccion: '🎵',
  categoria: 'descargas',
  descripcion: 'descargá una canción de Spotify como mp3',
  uso: 'spotify <enlace de Spotify>',
  espera: 15,
  ejecutar: (m) => tarea(m, {
    plataforma: P,
    entrada: entradaUrl(P, PATRON, '{p}spotify https://open.spotify.com/track/...'),
    scraper: 'spotify',
    obtener: async ({ spotifyTrack }, url) => spotifyTrack(url),
    enviar: async (m, t) => {
      const texto = ficha({
        plataforma: P,
        tipo: 'audio (mp3)',
        titulo: t.title || t.name,
        detalles: [
          t.artist && `👤 ${t.artist}`,
          t.album && `💿 ${t.album}${t.year ? ` (${t.year})` : ''}`,
          t.duration && `⏱ ${t.duration}`
        ]
      })
      const portada = t.cover || t.thumbnail
      if (portada) await enviarImagenTexto(m, portada, texto)
      else await m.reply(texto)
      const nombre = `${t.artist ? `${t.artist} - ` : ''}${t.title || t.name}`.replace(/[\\/:*?"<>|]/g, '').slice(0, 80)
      return enviarAudio(m, t.mp3, { fileName: `${nombre}.mp3` })
    }
  })
}
