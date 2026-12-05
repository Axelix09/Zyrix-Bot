// Zyrix Bot © Axelix09
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createLauncher, clientProfiles } from '@axel-dev09/zyrix'
import { createBot, vocabularioEs } from '@axel-dev09/zyrix/kit'
import config from './config.js'
import { conContexto, envolverUi } from './contexto.js'
import { instalar as instalarInteractivo } from './interactivo.js'
import { instalar as instalarControl } from './control.js'
import { ajustes, marcar } from './subbot-datos.js'
import { registrar, desregistrar, digitos } from './subbot-registry.js'
import { debeIgnorar, invalidarPolitica } from './subbot-policy.js'
import { ok, aviso, error as consolaError } from './consola.js'

const CARPETA = path.resolve('session-subbots')
const MEMORIA_MINIMA_MB = 250
const MOTIVOS_MUERTOS = new Set(['loggedOut', 'badSession', 'forbidden', 'multideviceMismatch', 'invalid-phone', 'auth-error'])
const MENSAJES = {
  soloGrupo: '👨‍👩‍👧‍👦 Este comando es solo para grupos.',
  soloPrivado: '💬 Este comando es solo para el privado.',
  soloAdmin: '🛡️ Solo los admins pueden usarlo.',
  soloDueno: '👑 Solo el dueño del bot.',
  botAdmin: '🤖 Necesito ser admin para hacer eso.',
  espera: (s) => `⏳ Esperá ${s}s antes de repetirlo.`,
  error: '⚠️ Algo salió mal, probá de nuevo.'
}

const entradas = new Map()
const espera = (ms) => new Promise((resuelve) => setTimeout(resuelve, ms))

fs.mkdirSync(CARPETA, { recursive: true })

const carpetaSesion = (numero) => path.join(CARPETA, numero)
const archivoPausa = (numero) => path.join(carpetaSesion(numero), '.paused')
const borrarSesion = (numero) => fs.rmSync(carpetaSesion(numero), { recursive: true, force: true })

const credsDe = (numero) => {
  try {
    const estado = JSON.parse(fs.readFileSync(path.join(carpetaSesion(numero), 'state.json'), 'utf8'))
    if (estado?.creds) return estado.creds
  } catch {}
  try {
    return JSON.parse(fs.readFileSync(path.join(carpetaSesion(numero), 'creds.json'), 'utf8'))
  } catch {
    return null
  }
}

export const tieneSesion = (numero) => Boolean(credsDe(numero)?.registered)
export const estaPausado = (numero) => fs.existsSync(archivoPausa(numero))
export const estaActivo = (numero) => entradas.has(String(numero))
export const listaActivos = () => [...entradas.keys()]
export const totalActivos = () => entradas.size
export const subbotsHabilitados = () => Boolean(ajustes.activado)
export const limiteActivos = () => Math.max(1, Number(ajustes.maximo) || 3)
export const duenoDe = (numero) => ajustes.sesiones?.[String(numero)]?.dueno || null
export const codigoPendiente = (numero) => entradas.get(String(numero))?.codigo || null
export const entradaDe = (numero) => entradas.get(String(numero)) || null

export const listarSesiones = () => {
  let nombres = []
  try {
    nombres = fs.readdirSync(CARPETA, { withFileTypes: true })
      .filter((item) => item.isDirectory() && /^\d{8,15}$/.test(item.name))
      .map((item) => item.name)
  } catch {}
  return nombres.map((numero) => ({
    numero,
    activo: entradas.has(numero),
    pausado: estaPausado(numero),
    conSesion: tieneSesion(numero),
    dueno: duenoDe(numero)
  }))
}

const memoriaSuficiente = () => os.freemem() / (1024 * 1024) >= MEMORIA_MINIMA_MB

const notificar = (entrada, nombre, ...args) => {
  Promise.resolve()
    .then(() => entrada.hooks?.[nombre]?.(...args))
    .catch(() => {})
}

const limpiarTemporizador = (entrada) => {
  if (entrada.temporizador) clearTimeout(entrada.temporizador)
  entrada.temporizador = null
}

const expirar = async (entrada) => {
  if (entradas.get(entrada.numero) !== entrada || !entrada.fresco) return
  entradas.delete(entrada.numero)
  desregistrar(entrada.numero)
  await entrada.launcher.stop().catch(() => {})
  borrarSesion(entrada.numero)
  aviso(`[subbots] +${entrada.numero} no se vinculó a tiempo; sesión descartada`)
  notificar(entrada, 'alExpirar')
}

const abrirEntrada = (entrada) => {
  limpiarTemporizador(entrada)
  entrada.codigo = null
  invalidarPolitica()
  if (entrada.fresco) {
    entrada.fresco = false
    ok(`[subbots] Vinculado +${entrada.numero} 🎉`)
    entrada.sock.sendMessage(`${entrada.numero}@s.whatsapp.net`, {
      text: `『 ✅ 』 *SUB-BOT ACTIVO*\n\n> ¡Tu sesión arrancó bien! 🥳\n> Tu número ahora funciona como *${config.nombre}* 😎\n> Probá *${config.prefijos[0]}menu* para ver los comandos.`
    }).catch(() => {})
  }
  if (!entrada.anunciado) {
    entrada.anunciado = true
    notificar(entrada, 'alAbrir')
  }
}

const falloEntrada = (entrada, { reason } = {}) => {
  limpiarTemporizador(entrada)
  if (entradas.get(entrada.numero) === entrada) entradas.delete(entrada.numero)
  desregistrar(entrada.numero)
  if (MOTIVOS_MUERTOS.has(reason) || !tieneSesion(entrada.numero)) {
    borrarSesion(entrada.numero)
    consolaError(`[subbots] Sesión eliminada +${entrada.numero} (${reason || 'sin motivo'})`)
    notificar(entrada, 'alCerrar', reason)
    return
  }
  aviso(`[subbots] +${entrada.numero} detenido (${reason || 'sin motivo'}); la sesión queda guardada`)
  notificar(entrada, 'alCerrar', reason)
}

const crearBotSubbot = (sock, numero) => {
  const botSub = createBot(sock, {
    vocabulario: vocabularioEs,
    prefijo: config.prefijos,
    duenos: config.duenos,
    espera: config.cooldown,
    leerAuto: true,
    mensajes: MENSAJES
  })
  botSub.startedAt = Date.now()
  botSub.config = config
  envolverUi(sock)
  sock.isSubBot = true
  sock.subbotNumero = numero
  const original = botSub.handler
  const envuelto = (m) => conContexto(botSub, sock, async () => {
    if (await debeIgnorar(sock, m.chat)) return
    await original(m)
  })
  sock.off('message', original)
  sock.on('message', envuelto)
  botSub.handler = envuelto
  instalarInteractivo(botSub)
  instalarControl(botSub)
  conContexto(botSub, sock, () => botSub.loadPlugins('./plugins', { watch: false, recursive: true }))
  return botSub
}

export const iniciarSubBot = (numero, hooks = {}) => {
  numero = String(numero)
  if (entradas.has(numero)) return entradas.get(numero)
  if (entradas.size >= limiteActivos()) {
    aviso(`[subbots] Límite de ${limiteActivos()} instancias alcanzado; rechazo +${numero}`)
    return null
  }
  if (!memoriaSuficiente()) {
    aviso(`[subbots] Memoria insuficiente para levantar +${numero}`)
    return null
  }
  fs.mkdirSync(carpetaSesion(numero), { recursive: true })
  fs.rmSync(archivoPausa(numero), { force: true })
  ajustes.sesiones[numero] ??= { dueno: hooks.dueno || numero, creado: Date.now() }
  if (hooks.dueno) ajustes.sesiones[numero].dueno = hooks.dueno
  marcar()

  const entrada = {
    numero,
    hooks,
    launcher: null,
    sock: null,
    temporizador: null,
    codigo: null,
    fresco: !tieneSesion(numero),
    anunciado: false
  }

  entrada.launcher = createLauncher({
    session: carpetaSesion(numero),
    phoneNumber: numero,
    signals: false,
    exit: false,
    printCode: false,
    autoReset: false,
    maxRelaunches: 8,
    reconnect: true,
    browser: clientProfiles.ubuntu('Chrome'),
    syncFullHistory: false,
    markOnlineOnConnect: false,
    queryTimeoutMs: 20000,
    setup: (sock) => {
      entrada.sock = sock
      return crearBotSubbot(sock, numero)
    },
    on: {
      'pairing-code': (_c, formatted) => {
        entrada.codigo = formatted
        if (!entrada.temporizador) {
          entrada.temporizador = setTimeout(
            () => void expirar(entrada),
            Math.max(60, Number(ajustes.vinculacionSegundos) || 300) * 1000
          )
        }
        notificar(entrada, 'alCodigo', formatted)
      },
      open: () => abrirEntrada(entrada),
      fatal: (info) => falloEntrada(entrada, info),
      issue: ({ type, name, code, error }) => {
        if (process.env.DEBUG) aviso(`[subbots:${numero}:${type}] ${name || code || error?.message || ''}`)
      }
    }
  })

  entradas.set(numero, entrada)
  registrar(numero)
  invalidarPolitica()
  entrada.launcher.start().catch((e) => consolaError(`[subbots] +${numero} no arrancó: ${e?.message || e}`))
  return entrada
}

export const pausarSubBot = async (numero) => {
  numero = String(numero)
  const entrada = entradas.get(numero)
  entradas.delete(numero)
  desregistrar(numero)
  invalidarPolitica()
  if (fs.existsSync(carpetaSesion(numero))) fs.writeFileSync(archivoPausa(numero), 'true')
  marcar()
  if (!entrada) return
  limpiarTemporizador(entrada)
  await entrada.launcher.stop().catch(() => {})
}

export const pausarTodos = async () => {
  const numeros = listaActivos()
  for (const numero of numeros) await pausarSubBot(numero)
  return numeros.length
}

export const borrarSubBot = async (numero) => {
  numero = String(numero)
  const entrada = entradas.get(numero)
  entradas.delete(numero)
  desregistrar(numero)
  for (const [chat, primario] of Object.entries(ajustes.primarios || {})) {
    if (digitos(primario) === numero) delete ajustes.primarios[chat]
  }
  delete ajustes.excluidos?.[numero]
  delete ajustes.sesiones[numero]
  marcar()
  invalidarPolitica()
  if (entrada) {
    limpiarTemporizador(entrada)
    await entrada.launcher.logout().catch(() => {})
  }
  borrarSesion(numero)
}

export const arranqueAutomatico = async () => {
  if (!subbotsHabilitados() || !ajustes.arranqueAuto) return
  const nombres = fs.readdirSync(CARPETA, { withFileTypes: true })
    .filter((item) => item.isDirectory() && /^\d{8,15}$/.test(item.name))
    .map((item) => item.name)
  for (const numero of nombres) {
    if (!tieneSesion(numero) && !estaPausado(numero)) borrarSesion(numero)
  }
  const elegibles = nombres.filter((numero) => tieneSesion(numero) && !estaPausado(numero)).slice(0, limiteActivos())
  if (!elegibles.length) return
  ok(`[subbots] Iniciando ${elegibles.length} sub-bot(s) guardados...`)
  for (const numero of elegibles) {
    if (!memoriaSuficiente()) {
      aviso('[subbots] Frené el arranque automático por falta de memoria')
      break
    }
    iniciarSubBot(numero)
    await espera(2000)
  }
}
