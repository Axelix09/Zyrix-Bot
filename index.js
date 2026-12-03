import { start, promptPhone } from '@axel-dev09/zyrix'
import { createBot, vocabularioEs } from '@axel-dev09/zyrix/kit'
import config from './src/config.js'
import { instalar as instalarInteractivo } from './src/interactivo.js'
import { guardarTodo } from './src/store.js'
import { mongoCerrar } from './src/mongo.js'
import { instalar as instalarControl } from './src/control.js'
import { enlazar } from './src/contexto.js'

const inicio = Date.now()
const color = (codigo, texto) => process.env.NO_COLOR ? texto : `\x1b[${codigo}m${texto}\x1b[0m`
const log = {
  cyan: (texto) => color(36, texto),
  green: (texto) => color(32, texto),
  yellow: (texto) => color(33, texto),
  red: (texto) => color(31, texto),
  magenta: (texto) => color(35, texto),
  blue: (texto) => color(34, texto),
  gray: (texto) => color(90, texto)
}

process.on('unhandledRejection', (e) => console.error(log.red('[unhandledRejection]'), e?.message || e))
process.on('uncaughtException', (e) => console.error(log.red('[uncaughtException]'), e?.message || e))
process.on('exit', guardarTodo)

await start({
  session: './session',
  phoneNumber: config.numero || (() => promptPhone('Número (con código de país, sin +): ')),
  browser: ['Ubuntu', 'Chrome', '22.04.4'],
  autoReset: true,
  maxRelaunches: 12,
  relaunchWindowMs: 10 * 60 * 1000,
  relaunchDelayMs: 3000,
  reconnect: true,
  maxReconnectAttempts: Infinity,
  signals: true,
  setup: (sock) => {
    const bot = createBot(sock, {
      vocabulario: vocabularioEs,
      prefijo: config.prefijos,
      duenos: config.duenos,
      espera: config.cooldown,
      leerAuto: true,
      mensajes: {
        soloGrupo: '👥 Este comando es solo para grupos.',
        soloPrivado: '💬 Este comando es solo para el privado.',
        soloAdmin: '🛡️ Solo los admins pueden usarlo.',
        soloDueno: '👑 Solo el dueño del bot.',
        botAdmin: '🤖 Necesito ser admin para hacer eso.',
        espera: (s) => `⏳ Esperá ${s}s antes de repetirlo.`,
        error: '⚠️ Algo salió mal, probá de nuevo.'
      }
    })
    bot.startedAt = inicio
    bot.config = config
    let pluginsListos
    const pluginsListosPromise = new Promise((resolve) => { pluginsListos = resolve })
    bot.use(async (_m, next) => {
      await pluginsListosPromise
      return next()
    })
    enlazar(bot)

    instalarInteractivo(bot)
    instalarControl(bot)

    bot.on('command', ({ m }) => m.react('✅').catch(() => {}))
    bot.on('command.error', ({ m, command, error }) => {
      console.error(log.red(`[${command?.names?.[0] ?? '?'}]`), error)
      m?.react?.('❌').catch(() => {})
    })
    bot.on('command.denied', ({ m }) => m.react('🚫').catch(() => {}))
    bot.on('plugin.error', ({ file, error }) => console.error(log.red(`[plugin ${file}]`), error))

    const inicioPlugins = Date.now()
    bot.loadPlugins('./plugins', {
      watch: process.env.NODE_ENV !== 'production',
      recursive: true
    }).then(({ loaded, failed }) => {
      console.log(log.cyan(`🔌 Plugins: ${loaded.length} cargados${failed.length ? `, ${failed.length} con error` : ''} en ${Date.now() - inicioPlugins} ms`))
    }).catch((error) => {
      console.error(log.red('❌ No se pudieron cargar los plugins:'), error)
    }).finally(() => pluginsListos())
    return () => {
      bot.stop()
      Promise.allSettled(guardarTodo()).finally(() => mongoCerrar())
    }
  },
  on: {
    'pairing-code': (_c, formatted) => console.log(`\n${log.magenta('🔑 Código de vinculación:')} ${log.magenta(formatted)}\n`),
    open: () => console.log(log.green('✅ Bot conectado')),
    status: ({ state, reason, name, restart }) => {
      if (state !== 'reconnecting') return
      const motivo = Number(reason) === 1006 ? 'cierre anormal del WebSocket (1006)' : name || reason
      console.log(log.yellow(`🔄 Reconectando (${motivo}${restart ? ', reinicio requerido' : ''})...`))
    },
    issue: ({ type, code, name, hostname, error }) => {
      const mensaje = error?.message || error
      const detalle = Object.fromEntries(Object.entries({ tipo: type, codigo: code, nombre: name, host: hostname, error: mensaje }).filter(([, v]) => v !== undefined))
      if (type === 'dns') return console.warn(log.yellow(`🌐 Falló la resolución DNS${hostname ? ` de ${hostname}` : ''}; revisar la red o DNS. Zyrix reintentará.`), detalle)
      if (type === 'network') return console.warn(log.yellow('🌐 Error de red al conectar con WhatsApp; Zyrix reintentará.'), detalle)
      if (type === 'websocket-handshake') return console.warn(log.yellow('⚠️ El WebSocket se cerró antes del handshake; revisar el error de red anterior si aparece.'), detalle)
      console.error(log.red('⚠️ Problema de conexión:'), detalle)
    },
    fatal: ({ reason }) => console.error(log.red('❌ Conexión perdida:'), reason)
  }
})
