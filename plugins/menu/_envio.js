// Zyrix Bot © Axelix09
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { sock, cfg } from '../../src/contexto.js'
import { partir } from './_texto.js'
import { conLetras } from '../../src/ui.js'

const ruta = (nombre) => fileURLToPath(new URL(`../../assets/${nombre}`, import.meta.url))

export const IMAGENES = {
  principal: ruta('categorias/principal.jpg'),
  directorio: ruta('categorias/principal.jpg')
}

export const imagenCategoria = (clave) => (/^[a-z0-9_-]+$/.test(clave || '') ? ruta(`categorias/${clave}.jpg`) : undefined)

const memoria = new Map()

// La foto va sola: el texto nunca depende del caption de la imagen, que WhatsApp recorta.
export const enviarFoto = async (m, imagen) => {
  const foto = await cargarImagen(imagen)
  if (!foto) return undefined
  try {
    return await sock.sendMessage(m.chat, { image: foto }, { quoted: citar(m) })
  } catch (error) {
    console.error('[menu] No se pudo mandar la foto:', error?.message || error)
    return undefined
  }
}

// Sin límite de texto: la foto va con el caption completo y, si WhatsApp no acepta tanto
// texto en un caption, la foto sale sola y el texto completo va después en sus partes.
export const enviarImagenConTexto = async (m, imagen, texto) => {
  const foto = await cargarImagen(imagen)
  if (!foto) return enviarTexto(m, texto)
  try {
    return await sock.sendMessage(m.chat, { image: foto, caption: texto }, { quoted: citar(m) })
  } catch (error) {
    console.error('[menu] No se pudo mandar la foto con el texto; va la foto y después el texto:', error?.message || error)
    await sock.sendMessage(m.chat, { image: foto }, { quoted: citar(m) })
    return enviarTexto(m, texto)
  }
}

const cargarImagen = async (archivo) => {
  if (!archivo || !existsSync(archivo)) return undefined
  if (!memoria.has(archivo)) memoria.set(archivo, await readFile(archivo))
  return memoria.get(archivo)
}

export const desenvolver = (mensaje) => {
  let actual = mensaje
  for (let i = 0; i < 5 && actual; i++) {
    const dentro = actual.ephemeralMessage?.message || actual.viewOnceMessage?.message || actual.viewOnceMessageV2?.message || actual.documentWithCaptionMessage?.message
    if (!dentro) break
    actual = dentro
  }
  return actual
}

export const esRespuesta = (m) => {
  const msg = desenvolver(m.message)
  return Boolean(msg?.interactiveResponseMessage || msg?.listResponseMessage || msg?.buttonsResponseMessage || msg?.templateButtonReplyMessage)
}

export const citar = (m) => (esRespuesta(m) ? undefined : m.event)

export const enviarTexto = async (m, texto) => {
  const partes = partir(texto)
  for (const [i, parte] of partes.entries()) await sock.sendText(m.chat, conLetras(parte), { quoted: i === 0 ? citar(m) : undefined })
}

export const enviarInteractivo = async (m, { imagen, texto, botones }) => {
  const opciones = {
    text: conLetras(texto),
    footer: `${cfg.nombre} · ${cfg.prefijos[0]}menu`,
    buttons: botones,
    quoted: citar(m)
  }
  const foto = await cargarImagen(imagen)
  if (foto) {
    try {
      return await sock.sendInteractive(m.chat, { ...opciones, image: foto })
    } catch (error) {
      if (!/upload|fetch|media|network|econn|enotfound|timeout/i.test(String(error?.message || error))) throw error
    }
  }
  return sock.sendInteractive(m.chat, opciones)
}

export const conRespaldo = async (etiqueta, intento, respaldo) => {
  try {
    return await intento()
  } catch (error) {
    console.error(`[menu] No se pudo enviar ${etiqueta}; envío texto:`, error?.message || error)
    return respaldo()
  }
}
