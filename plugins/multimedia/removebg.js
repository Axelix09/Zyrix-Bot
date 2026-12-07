// Zyrix Bot © Axelix09
import { sock } from '../../src/contexto.js'
import { esImagen, conArchivo, adjunto } from './_multimedia.js'

const QUITAR = 'https://api.remove.bg/v1.0/removebg'

export const sinFondo = async (buffer, clave) => {
  const cuerpo = new FormData()
  cuerpo.append('image_file', new Blob([buffer]), 'imagen')
  cuerpo.append('size', 'auto')
  const r = await fetch(QUITAR, {
    method: 'POST',
    headers: { 'X-Api-Key': clave },
    body: cuerpo,
    signal: AbortSignal.timeout(60000)
  })
  if (!r.ok) {
    const detalle = await r.json().catch(() => null)
    throw new Error(detalle?.errors?.[0]?.title || `remove.bg respondió ${r.status}`)
  }
  return Buffer.from(await r.arrayBuffer())
}

export default {
  nombres: ['removebg', 'sinfondo'],
  reaccion: '✂️',
  descripcion: 'quita el fondo de una imagen (necesita clave de remove.bg)',
  uso: 'removebg (adjuntá o respondé una imagen)',
  categoria: 'multimedia',
  ejecutar: (m) => {
    const clave = process.env.REMOVEBG_KEY
    if (!clave) return m.reply('Para quitar fondos necesito una clave gratis de remove.bg/api. El dueño tiene que configurarla como REMOVEBG_KEY.')
    return conArchivo(m, esImagen, async ({ ctx, m }) => {
      try {
        const png = await sinFondo(await ctx.download(), clave)
        return await sock.sendImage(m.chat, png, { ...adjunto(m), caption: '✂️ Fondo quitado.' })
      } catch (error) {
        return m.reply(`⚠️ No pude quitar el fondo: ${error?.message || 'error desconocido'}`)
      }
    })
  }
}
