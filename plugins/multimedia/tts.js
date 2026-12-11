// Zyrix Bot © Axelix09
import { sock } from '../../src/contexto.js'
import { luxBin } from '../../src/scrapers/_lux.js'

const VOCES = {
  mx: 'es-MX-DaliaNeural', ar: 'es-AR-ElenaNeural', es: 'es-ES-ElviraNeural',
  co: 'es-CO-GonzaloNeural', cl: 'es-CL-CatalinaNeural', us: 'es-US-AlonsoNeural',
  pe: 'es-PE-CamilaNeural', ve: 'es-VE-SebastianNeural'
}

export default {
  nombres: ['tts', 'voz'],
  reaccion: '🗣️',
  categoria: 'multimedia',
  descripcion: 'convierte tu texto en voz',
  uso: 'tts <texto> [| mx, ar, es, co, cl, us, pe, ve]',
  espera: 20,
  ejecutar: async (m) => {
    const bruto = (m.argText || m.getQuoted?.()?.text || '').trim()
    if (!bruto) return m.reply('Uso: tts hola mundo\nO con acento: tts hola mundo | ar')
    if (bruto.length > 620) return m.reply('Muy largo, máximo 600 caracteres.')
    const [texto, pedido] = bruto.split('|').map((p) => p.trim())
    const voz = VOCES[(pedido || '').toLowerCase()] || VOCES.mx
    if (pedido && !VOCES[pedido.toLowerCase()]) return m.reply('Acento no disponible. Usa: mx, ar, es, co, cl, us, pe o ve.')
    await m.react('⏳').catch(() => {})
    const audio = await luxBin('/api/canvas/tts', { text: texto, voice: voz }).catch((e) => {
      m.reply(`No pude generar la voz. ${e.message}`.slice(0, 200))
      return null
    })
    if (!audio) { await m.react('❌').catch(() => {}); return }
    await sock.sendMessage(m.chat, { audio, mimetype: 'audio/mpeg', ptt: true }, { quoted: m.event })
    await m.react('✅').catch(() => {})
  }
}
