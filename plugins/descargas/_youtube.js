// Zyrix Bot © Axelix09
import { cfg, sock } from '../../src/contexto.js'
import { PLATAFORMAS, ficha, segundos } from './_ficha.js'
import { enviarAudio, enviarVideo } from './_medios.js'

export const P = PLATAFORMAS.youtube

const MINIATURAS = new Map()

const descargarMiniatura = async (url) => {
  const control = new AbortController()
  const reloj = setTimeout(() => control.abort(), 8000)
  try {
    const respuesta = await fetch(url, { signal: control.signal, redirect: 'follow' })
    if (!respuesta.ok) return null
    if (!(respuesta.headers.get('content-type') || '').startsWith('image/')) return null
    const datos = Buffer.from(await respuesta.arrayBuffer())
    return datos.length > 1000 ? datos : null
  } catch {
    return null
  } finally {
    clearTimeout(reloj)
  }
}

export const miniatura = async (r) => {
  const id = /(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/.exec(r.source || '')?.[1] || /([\w-]{11})\./.exec(r.thumbnail || '')?.[1]
  if (id && MINIATURAS.has(id)) return MINIATURAS.get(id)
  const candidatas = [r.thumbnail, id && `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, id && `https://i.ytimg.com/vi/${id}/mqdefault.jpg`].filter(Boolean)
  for (const url of candidatas) {
    const datos = await descargarMiniatura(url)
    if (datos) {
      if (id && MINIATURAS.size > 120) MINIATURAS.clear()
      if (id) MINIATURAS.set(id, datos)
      return datos
    }
  }
  return null
}

const vista = (r, tipo, foto) => ({
  title: String(r.title || P.nombre || 'YouTube').slice(0, 90),
  body: `${tipo === 'audio' ? '🎧' : '🎬'} ${r.duration}${r.quality ? ` · ${r.quality}` : ''}${r.author ? ` · ${r.author}` : ''}`.slice(0, 90),
  mediaType: 1,
  renderLargerThumbnail: true,
  showAdAttribution: true,
  sourceUrl: r.source,
  ...(foto ? { thumbnail: foto } : { thumbnailUrl: r.thumbnail })
})

const limiteMinutos = (tipo) => (tipo === 'audio' ? cfg.descargas?.maxMinutosAudio ?? 30 : cfg.descargas?.maxMinutosVideo ?? 15)

export const verificarDuracion = (r, tipo) => {
  const maximo = limiteMinutos(tipo)
  if (segundos(r.duration) > maximo * 60) throw new Error(`Dura ${r.duration} y el máximo es de ${maximo} minutos.`)
}

export const tarjeta = (r, tipo) =>
  ficha({
    plataforma: P,
    tipo: tipo === 'audio' ? 'audio' : `video ${r.quality || ''}`.trim(),
    titulo: r.title,
    detalles: [r.author && `👤 ${r.author}`, `⏱ ${r.duration}${r.quality ? ` · ${r.quality}` : ''}`]
  })

export const entregarAudio = async (m, r) => {
  verificarDuracion(r, 'audio')
  const texto = tarjeta(r, 'audio')
  const foto = await miniatura(r)
  if (foto) await sock.sendImage(m.chat, foto, { caption: texto, quoted: m.event }).catch(() => m.reply(texto))
  else await m.reply(texto)
  return enviarAudio(m, r.url, { fileName: r.filename, adReply: vista(r, 'audio', foto) })
}

export const entregarVideo = async (m, r) => {
  verificarDuracion(r, 'video')
  const foto = await miniatura(r)
  return enviarVideo(m, r.url, tarjeta(r, 'video'), null, { adReply: vista(r, 'video', foto) })
}
