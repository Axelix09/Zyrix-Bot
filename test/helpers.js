import { EventEmitter } from 'node:events'
import { createBot, vocabularioEs } from '@axel-dev09/zyrix/kit'
import config from '../src/config.js'
import { enlazar } from '../src/contexto.js'

const GRUPO = '120363000000000000@g.us'
const DUENO = `${config.duenos[0]}@s.whatsapp.net`
const USUARIO = '5491111111111@s.whatsapp.net'

const meta = {
  id: GRUPO,
  subject: 'Grupo de prueba',
  participants: [
    { id: USUARIO, isAdmin: false },
    { id: DUENO, isAdmin: true },
    { id: '5492222222222@s.whatsapp.net', isAdmin: true }
  ]
}

const ENVIOS = ['sendVideo', 'sendImage', 'sendAudio', 'sendDocument', 'sendAlbum', 'sendText']

export const crearEntorno = async () => {
  const base = new EventEmitter()
  const enviados = []
  const reacciones = []
  const simular = {}
  const sock = new Proxy(base, {
    get: (objetivo, propiedad) => {
      if (propiedad in objetivo) return typeof objetivo[propiedad] === 'function' ? objetivo[propiedad].bind(objetivo) : objetivo[propiedad]
      if (propiedad === 'groups') return new Proxy({}, { get: () => async () => undefined })
      if (propiedad === 'auth') return { state: { creds: { me: { id: '5490000000000:1@s.whatsapp.net' } } } }
      if (propiedad === 'logger') return { error: () => {}, info: () => {}, warn: () => {} }
      if (propiedad === 'getJidAliases') return (jid) => [jid]
      if (propiedad === 'groupMetadata') return async () => meta
      if (propiedad === 'waitForMessage') return async () => null
      if (typeof propiedad === 'symbol' || propiedad === 'then') return undefined
      if (simular[propiedad]) return simular[propiedad]
      if (ENVIOS.includes(propiedad)) return async (...args) => { enviados.push([propiedad, ...args]); return { key: { id: 'R' } } }
      return async () => ({ key: { id: 'R' } })
    }
  })
  const bot = createBot(sock, {
    vocabulario: vocabularioEs,
    prefijo: config.prefijos,
    duenos: config.duenos,
    espera: 0,
    leerAuto: false
  })
  bot.startedAt = Date.now()
  bot.config = config
  enlazar(bot)
  const errores = []
  bot.on('plugin.error', ({ file, error }) => errores.push(`${file}: ${error.message}`))
  bot.on('command.error', ({ command, error }) => errores.push(`${command?.id}: ${error.message}`))
  const carga = await bot.loadPlugins('./plugins', { recursive: true, watch: false })

  const ejecutar = async (texto, { grupo = false, sender = DUENO, citado = null, espera = 25 } = {}) => {
    const respuestas = []
    const registrar = async (contenido) => {
      respuestas.push(typeof contenido === 'string' ? contenido : JSON.stringify(contenido))
      return { key: { id: 'R' } }
    }
    sock.emit('message', {
      text: texto,
      chat: grupo ? GRUPO : sender,
      sender,
      isGroup: grupo,
      fromMe: false,
      offline: false,
      id: `ID${Math.random()}`,
      mentions: [],
      key: { id: 'K', remoteJid: grupo ? GRUPO : sender },
      event: {},
      pushName: 'Prueba',
      reply: registrar,
      say: registrar,
      react: async (emoji) => { reacciones.push(emoji) },
      read: async () => {},
      delete: async () => {},
      isAdmin: async () => true,
      isBotAdmin: async () => true,
      group: async () => meta,
      ask: async () => null,
      getQuoted: () => (citado ? { text: citado } : null),
      sock
    })
    await new Promise((resolver) => setTimeout(resolver, espera))
    return respuestas.join('\n')
  }

  return { bot, sock, errores, carga, ejecutar, enviados, reacciones, simular, prefijo: config.prefijos[0], cerrar: () => bot.stop() }
}
