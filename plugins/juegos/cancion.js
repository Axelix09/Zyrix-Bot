// Zyrix Bot © Axelix09
import { rm } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { yta } from '../../src/scrapers/youtube.js'
import { ffmpeg } from '../multimedia/_multimedia.js'
import { dinero } from '../../src/economia.js'
import { premiar } from '../../src/juegos.js'
import { identidad, mismo, normalizar, esBot } from '../../src/util.js'
import { negrita, chica, arroba } from '../../src/ui.js'
import { bot, sock } from '../../src/contexto.js'
import { cabecera, elegir, variantes, casi, notaTope } from './_juegos.js'
import { tomar, soltar, anunciarCierre } from './_motor.js'
import { descargarTmp } from '../descargas/_medios.js'

const CANCIONES = [
  { titulo: 'Bohemian Rhapsody', artista: 'Queen' },
  { titulo: 'Imagine', artista: 'John Lennon' },
  { titulo: 'Billie Jean', artista: 'Michael Jackson' },
  { titulo: 'Smells Like Teen Spirit', artista: 'Nirvana' },
  { titulo: 'Creep', artista: 'Radiohead' },
  { titulo: 'Wonderwall', artista: 'Oasis' },
  { titulo: 'Rolling in the Deep', artista: 'Adele' },
  { titulo: 'Shape of You', artista: 'Ed Sheeran' },
  { titulo: 'Uptown Funk', artista: 'Mark Ronson' },
  { titulo: 'Blinding Lights', artista: 'The Weeknd' },
  { titulo: 'Bad Guy', artista: 'Billie Eilish' },
  { titulo: 'Levitating', artista: 'Dua Lipa' },
  { titulo: 'De Música Ligera', artista: 'Soda Stereo' },
  { titulo: 'Persiana Americana', artista: 'Soda Stereo' },
  { titulo: 'Matador', artista: 'Los Fabulosos Cadillacs' },
  { titulo: 'Afuera', artista: 'Caifanes' },
  { titulo: 'La Celula Que Explota', artista: 'Jaguares' },
  { titulo: 'Lucha De Gigantes', artista: 'Nacha Pop' },
  { titulo: 'Me Gustas Tu', artista: 'Manu Chao' },
  { titulo: 'La Bicicleta', artista: 'Carlos Vives' },
  { titulo: 'Vivir Mi Vida', artista: 'Marc Anthony' },
  { titulo: 'Bailando', artista: 'Enrique Iglesias' },
  { titulo: 'Despacito', artista: 'Luis Fonsi' },
  { titulo: 'Gasolina', artista: 'Daddy Yankee' },
  { titulo: 'Con Altura', artista: 'Rosalia' },
  { titulo: 'Yo Perreo Sola', artista: 'Bad Bunny' },
  { titulo: 'Ojitos Lindos', artista: 'Bad Bunny' },
  { titulo: 'Quevedo Bzrp Music Sessions Vol 52', artista: 'Bizarrap' },
  { titulo: 'Mon Amour', artista: 'zzoilo' },
  { titulo: 'China', artista: 'Anuel AA' },
  { titulo: 'Tusa', artista: 'Karol G' },
  { titulo: 'Provenza', artista: 'Karol G' },
  { titulo: 'Gatubela', artista: 'Karol G' },
  { titulo: 'Una Noche En Medellin', artista: 'Cris Mj' },
  { titulo: 'Polka', artista: 'BB Asul' },
  { titulo: 'Ojos Marrones', artista: 'Lasso' },
  { titulo: 'Yandel 150', artista: 'Yandel' },
  { titulo: 'Ella Baila Sola', artista: 'Eslabon Armado' }
]

const PREMIO = 80

const BONO_RAPIDO = 30

const SEGUNDOS = 45

const Recorte = (archivo, salida) => ffmpeg(['-ss', '30', '-t', '6', '-i', archivo, '-vn', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '96k', salida])

const tituloLimpio = (t) => String(t).split('(')[0].split('[')[0].replace(/official|video|audio|lyric|letra|hd|4k/gi, '').trim()

export default {
  nombres: ['cancion', 'adivinacancion'],
  descripcion: 'suena un fragmento y adivinás la canción (requiere ffmpeg en el host)',
  uso: 'cancion',
  categoria: 'juegos',
  espera: 20,
  ejecutar: async (m) => {
    if (!tomar(m, 'Adiviná la canción')) return
    const id = identidad(sock, m.sender)
    const chat = m.chat
    let archivo = null
    let recorte = null
    try {
      const cancion = elegir(`cancion:${chat}`, CANCIONES, 20)
      await m.say(`${cabecera('🎧', 'Adiviná la canción', `⏱ ${SEGUNDOS} s`, dinero(PREMIO))}\n${chica('Buscando el fragmento... 🎶')}`)

      const r = await yta(`${cancion.artista} ${cancion.titulo} audio`)
      archivo = await descargarTmp(r.downloadUrl || r.url, { ext: 'mp3', maxMB: 15 })
      recorte = join(tmpdir(), `zyrix-cancion-${randomUUID()}.mp3`)
      try {
        await Recorte(archivo, recorte)
      } catch {
        await ffmpeg(['-ss', '5', '-t', '6', '-i', archivo, '-vn', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '96k', recorte])
      }

      const validas = variantes([tituloLimpio(cancion.titulo), cancion.titulo, ...(cancion.aliases || [])])
      const listaValidas = [...validas]

      await sock.sendAudio(chat, { path: recorte }, { mimetype: 'audio/mpeg' })
      await sock.sendText(chat, `${cabecera('🎧', 'Adiviná la canción', `⏱ ${SEGUNDOS} s`, dinero(PREMIO))}\n${chica('¿Qué canción es? Escribí el título.')}`)

      const inicio = Date.now()
      const fuera = new Set()
      let ganador = null
      while (Date.now() < inicio + SEGUNDOS * 1000) {
        const resp = await sock.waitForMessage((x) => {
          if (x.chat !== chat || x.fromMe || !x.text || bot.parse(x.text)) return false
          if (esBot(sock, x.sender)) return false
          const quien = identidad(sock, x.sender)
          if (fuera.has(quien)) return false
          const t = normalizar(x.text).replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()
          if (!t) return false
          return validas.has(t) || casi(t, listaValidas)
        }, Math.max(inicio + SEGUNDOS * 1000 - Date.now(), 50))
        if (!resp) break
        const t = normalizar(resp.text).replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()
        if (validas.has(t)) {
          ganador = resp
          break
        }
        fuera.add(identidad(sock, resp.sender))
        await sock.sendText(chat, `❌ ${arroba(resp.sender)} ${chica('no es, probá de nuevo.')}`, { mentions: [resp.sender] })
      }

      const titulo = `${cancion.titulo} · ${cancion.artista}`
      if (!ganador) {
        await sock.sendText(chat, `⌛ ${negrita(chica('Se acabó el tiempo'))}\n> ${chica('Era')} ▸ ${negrita(titulo)}`)
        return
      }
      const rapido = Date.now() - inicio < 10000
      const res = premiar(chat, identidad(sock, ganador.sender), 'cancion', PREMIO + (rapido ? BONO_RAPIDO : 0))
      await sock.sendText(chat, [
        `🎶 ${negrita(titulo)}`,
        `⚡ ${arroba(ganador.sender)} ${chica('la adivinó')}  ${chica(`Premio ▸ ▲ ${dinero(res.pagado)}${rapido ? ' (⚡ bono rapidez)' : ''}`)}`,
        notaTope(res, 'Adiviná la canción')
      ].filter(Boolean).join('\n'), { mentions: [ganador.sender] })
      await anunciarCierre(chat, res)
    } catch {
      await m.say(`😖 ${chica('No pude conseguir el fragmento ahora (necesito ffmpeg en el host y que YouTube responda). Probá de nuevo en un rato.')}`).catch(() => {})
    } finally {
      await rm(archivo, { force: true }).catch(() => {})
      await rm(recorte, { force: true }).catch(() => {})
      soltar(m)
    }
  }
}
