import './_entorno.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { crearEntorno } from './helpers.js'
import { fuentes, razonDe, extraerUrl } from '../plugins/descargas/_descarga.js'
import { esUrlPublica, megas, mimeDe } from '../plugins/descargas/_medios.js'
import { segundos, ficha, PLATAFORMAS } from '../plugins/descargas/_ficha.js'

const entorno = await crearEntorno()
test.after(() => entorno.cerrar())
const p = entorno.prefijo

const CDN = 'https://cdn.example.com'
let falsos = {}
let fetchOriginal
let pedidos
let cabeceras

// Las descargas deben llegar como archivo local o Buffer, nunca como URL.
const vinoDeTmp = (media, url) => {
  assert.equal(media?.url, undefined, 'no debe mandarse una URL directa')
  assert.equal(typeof media?.path, 'string')
  assert.ok(pedidos.includes(url), `no se bajó ${url}`)
}

test.beforeEach(() => {
  entorno.enviados.length = 0
  entorno.reacciones.length = 0
  for (const clave of Object.keys(entorno.simular)) delete entorno.simular[clave]
  falsos = {}
  pedidos = []
  cabeceras = []
  fuentes.cargar = async (nombre) => {
    if (!falsos[nombre]) throw Object.assign(new Error(`Cannot find package ${nombre}`), { code: 'ERR_MODULE_NOT_FOUND' })
    return falsos[nombre]
  }
  fetchOriginal = globalThis.fetch
  globalThis.fetch = async (url, init) => {
    pedidos.push(String(url))
    cabeceras.push(init?.headers || {})
    return new Response(Buffer.from(`bytes de ${url}`), { status: 200, headers: { 'content-type': 'application/octet-stream' } })
  }
})

test.afterEach(() => {
  globalThis.fetch = fetchOriginal
})

const correr = (texto, opciones = {}) => entorno.ejecutar(`${p}${texto}`, { espera: 120, ...opciones })

const envios = (tipo) => entorno.enviados.filter(([t]) => t === tipo)

test('esUrlPublica rechaza direcciones internas y acepta las públicas', () => {
  for (const mala of ['http://localhost/a', 'http://127.0.0.1/a', 'http://10.0.0.5/a', 'http://192.168.1.4/a', 'http://172.20.1.1/a', 'http://169.254.169.254/a', 'http://[::1]/a', 'http://[fd00::1]/a', 'ftp://cdn.example.com/a', 'file:///etc/passwd', 'no es una url', 'http://servidor.local/a']) {
    assert.equal(esUrlPublica(mala), false, mala)
  }
  for (const buena of ['https://cdn.example.com/a.mp4', 'http://fcdn.example.com/a', 'https://172.15.0.1/a', 'https://8.8.8.8/a']) {
    assert.equal(esUrlPublica(buena), true, buena)
  }
})

test('megas, mimeDe, segundos y extraerUrl interpretan los datos de las fuentes', () => {
  assert.equal(megas('12.5 MB'), 12.5)
  assert.equal(megas('2GB'), 2048)
  assert.equal(megas('512 KB'), 0.5)
  assert.equal(megas('N/A'), null)
  assert.equal(mimeDe('app.APK'), 'application/vnd.android.package-archive')
  assert.equal(mimeDe('sin-extension'), 'application/octet-stream')
  assert.equal(segundos('3:25'), 205)
  assert.equal(segundos('1:02:03'), 3723)
  assert.equal(segundos('en vivo'), 0)
  assert.equal(extraerUrl({ argText: 'mirá https://vm.tiktok.com/abc/). genial', getQuoted: () => null }), 'https://vm.tiktok.com/abc/')
  assert.equal(extraerUrl({ argText: '', getQuoted: () => ({ text: 'link: https://x.com/u/status/1' }) }), 'https://x.com/u/status/1')
})

test('razonDe traduce los errores técnicos a mensajes claros', () => {
  assert.match(razonDe(Object.assign(new Error('x'), { code: 'ERR_MODULE_NOT_FOUND' })), /npm install/)
  assert.match(razonDe(new Error('timeout of 10000ms exceeded')), /tardó demasiado/)
  assert.match(razonDe(new Error('getaddrinfo ENOTFOUND api.example.com')), /conexión/)
  assert.match(razonDe(new Error('Request failed with status code 429')), /demasiadas solicitudes/)
  assert.match(razonDe(new Error('Este contenido es privado')), /privado/)
  assert.equal(razonDe(new Error('No se encontró el video.')), 'No se encontró el video.')
  assert.match(razonDe(new Error('x'.repeat(400))), /no respondió/)
})

test('sin enlace o con un enlace de otra plataforma se explica el uso y no se llama al scraper', async () => {
  const vacio = await correr('tiktok')
  assert.match(vacio, /Pegá un enlace así/)
  const ajeno = await correr('tiktok https://www.youtube.com/watch?v=1')
  assert.match(ajeno, /no parece ser de TikTok/)
  assert.deepEqual(entorno.reacciones, [])
  assert.equal(entorno.enviados.length, 0)
})

test('tiktok envía el video en HD con su ficha y reacciona con ⏳ y ✅', async () => {
  falsos.tiktok = { tiktokDownload: async () => ({ title: 'Un baile', type: 'video', download: { hd: `${CDN}/hd.mp4`, sd: `${CDN}/sd.mp4` }, music: `${CDN}/m.mp3` }) }
  await correr('tiktok https://vm.tiktok.com/ZM123/')
  const [[, , media, opciones]] = envios('sendVideo')
  vinoDeTmp(media, `${CDN}/hd.mp4`)
  assert.match(opciones.caption, /🎵 \*TIKTOK\*  ▸  video HD/)
  assert.match(opciones.caption, /_Un baile_/)
  assert.deepEqual(entorno.reacciones, ['⏳', '✅'])
})

test('tiktok puede enviar solo el sonido y un enlace respondido también sirve', async () => {
  falsos.tiktok = { tiktokDownload: async () => ({ title: 'Mi canción', type: 'video', download: { hd: `${CDN}/hd.mp4`, sd: `${CDN}/hd.mp4` }, music: `${CDN}/m.mp3` }) }
  await correr('tiktok audio', { citado: 'https://www.tiktok.com/@u/video/1' })
  const [[, , media, opciones]] = envios('sendAudio')
  vinoDeTmp(media, `${CDN}/m.mp3`)
  assert.equal(opciones.mimetype, 'audio/mpeg')
  assert.equal(envios('sendVideo').length, 0)
})

test('tiktok de fotos arma un álbum con la primera imagen con texto', async () => {
  falsos.tiktok = { tiktokDownload: async () => ({ title: 'Fotos', type: 'images', images: [`${CDN}/1.jpg`, `${CDN}/2.jpg`, `${CDN}/3.jpg`], download: {} }) }
  await correr('tiktok https://www.tiktok.com/@u/photo/1')
  const [[, , items]] = envios('sendAlbum')
  assert.equal(items.length, 3)
  assert.match(items[0].caption, /3 fotos/)
  assert.equal(items[1].caption, undefined)
  assert.equal(typeof items[0].image.path, 'string')
  assert.equal(items[0].image.url, undefined)
  assert.equal(pedidos.length, 3)
})

test('si falla el envío por archivo tmp se manda el mismo archivo como Buffer, nunca por URL', async () => {
  falsos.tiktok = { tiktokDownload: async () => ({ title: 'x', type: 'video', download: { hd: `${CDN}/hd.mp4`, sd: `${CDN}/hd.mp4` } }) }
  let intentos = 0
  entorno.simular.sendVideo = async (chat, media, opciones) => {
    intentos++
    if (!Buffer.isBuffer(media)) throw new Error('no pude leer el archivo')
    entorno.enviados.push(['sendVideo', chat, media, opciones])
  }
  await correr('tiktok https://www.tiktok.com/@u/video/2')
  assert.equal(intentos, 2)
  assert.ok(Buffer.isBuffer(envios('sendVideo')[0][2]))
  assert.deepEqual(pedidos, [`${CDN}/hd.mp4`])
  assert.deepEqual(entorno.reacciones, ['⏳', '✅'])
})

test('un error del scraper se informa con una razón clara y reacciona con ❌', async () => {
  falsos.tiktok = { tiktokDownload: async () => { throw new Error('timeout of 10000ms exceeded') } }
  const respuesta = await correr('tiktok https://www.tiktok.com/@u/video/3')
  assert.match(respuesta, /TIKTOK\*  ▸  no se pudo descargar/)
  assert.match(respuesta, /tardó demasiado/)
  assert.deepEqual(entorno.reacciones, ['⏳', '❌'])
  falsos.tiktok = { tiktokDownload: async () => ({ title: 'ok', type: 'video', download: { hd: `${CDN}/a.mp4`, sd: `${CDN}/a.mp4` } }) }
  entorno.enviados.length = 0
  await correr('tiktok https://www.tiktok.com/@u/video/4', { sender: '5491111111111@s.whatsapp.net' })
  assert.equal(envios('sendVideo').length, 1)
})

test('si faltan las dependencias el mensaje indica ejecutar npm install', async () => {
  const respuesta = await correr('facebook https://www.facebook.com/watch?v=1')
  assert.match(respuesta, /npm install/)
})

test('instagram envía cada video y un álbum con las fotos, con el texto solo una vez', async () => {
  falsos.instagram = {
    igDownload: async () => ({
      type: 'post',
      items: [
        { type: 'video', url: `${CDN}/v1.mp4` }, { type: 'video', url: `${CDN}/v2.mp4` },
        { type: 'image', url: `${CDN}/i1.jpg` }, { type: 'image', url: `${CDN}/i2.jpg` }
      ]
    })
  }
  await correr('instagram https://www.instagram.com/p/ABC/')
  const videos = envios('sendVideo')
  assert.equal(videos.length, 2)
  assert.match(videos[0][3].caption, /publicación · 2 videos/)
  assert.equal(videos[1][3].caption, undefined)
  assert.equal(envios('sendAlbum')[0][2][0].caption, undefined)
})

test('igperfil muestra los datos públicos con el avatar', async () => {
  falsos.instagram = { igStalk: async () => ({ username: 'zyrix', fullName: 'Zyrix Bot', bio: 'Un bot', followers: '1.2K', following: '10', posts: '33', isPrivate: false, isVerified: true, avatar: `${CDN}/a.jpg`, url: 'https://www.instagram.com/zyrix' }) }
  await correr('igperfil @zyrix')
  const [[, , , opciones]] = envios('sendImage')
  assert.match(opciones.caption, /perfil de @zyrix/)
  assert.match(opciones.caption, /Seguidores ▸ 1\.2K/)
  assert.match(opciones.caption, /✅ Verificada/)
})

test('facebook elige el video y puede entregar el audio', async () => {
  falsos.facebook = { fgetDownload: async () => ({ title: 'Clip', downloads: [{ type: 'video', quality: '720p', url: `${CDN}/720.mp4` }, { type: 'video', quality: '360p', url: `${CDN}/360.mp4` }, { type: 'audio', quality: 'mp3', url: `${CDN}/a.mp3` }] }) }
  await correr('facebook https://www.facebook.com/watch?v=1')
  vinoDeTmp(envios('sendVideo')[0][2], `${CDN}/720.mp4`)
  assert.match(envios('sendVideo')[0][3].caption, /video 720p/)
  entorno.enviados.length = 0
  await correr('fb https://www.facebook.com/watch?v=1 audio', { sender: '5491111111111@s.whatsapp.net' })
  vinoDeTmp(envios('sendAudio')[0][2], `${CDN}/a.mp3`)
})

test('twitter distingue fotos y videos', async () => {
  falsos.twitter = { twtDownload: async (url) => (url.includes('/1') ? { type: 'image', images: [`${CDN}/a.jpg`, `${CDN}/b.jpg`] } : { type: 'video', hd: `${CDN}/hd.mp4`, sd: `${CDN}/sd.mp4`, audio: null }) }
  await correr('twitter https://x.com/u/status/1')
  assert.equal(envios('sendAlbum').length, 1)
  await correr('x https://x.com/u/status/2', { sender: '5491111111111@s.whatsapp.net' })
  assert.match(envios('sendVideo')[0][3].caption, /video HD/)
  const sinAudio = await correr('twitter https://x.com/u/status/2 audio', { sender: '5493333333333@s.whatsapp.net' })
  assert.match(sinAudio, /no ofrece el audio/)
})

test('threads entrega video o foto', async () => {
  falsos.threads = { threadsDownload: async (url) => (url.endsWith('v') ? { type: 'video', hd: `${CDN}/t.mp4`, sd: `${CDN}/t.mp4` } : { type: 'image', image: `${CDN}/t.jpg`, images: [`${CDN}/t.jpg`] }) }
  await correr('threads https://www.threads.net/@u/post/v')
  assert.equal(envios('sendVideo').length, 1)
  await correr('threads https://www.threads.net/@u/post/f', { sender: '5491111111111@s.whatsapp.net' })
  assert.equal(envios('sendImage').length, 1)
})

test('pinterest busca imágenes y baja un pin con el Referer correcto', async () => {
  falsos.pinterest = {
    pinimg: async (q) => (q.startsWith('http')
      ? { type: 'video', title: 'Pin', video: `${CDN}/p.mp4`, url: 'https://www.pinterest.com/pin/1/' }
      : Array.from({ length: 10 }, (_, i) => ({ image: `${CDN}/${i}.jpg`, url: `https://www.pinterest.com/pin/${i}/` }))),
    pinvid: async () => [{ index: 1, video: `${CDN}/v.mp4` }]
  }
  await correr('pinterest gatos')
  assert.equal(envios('sendAlbum')[0][2].length, 4)
  assert.ok(pedidos.length === 4)
  entorno.enviados.length = 0
  await correr('pin https://pin.it/abc', { sender: '5491111111111@s.whatsapp.net' })
  const [[, , media]] = envios('sendVideo')
  assert.equal(media.url, undefined)
  assert.equal(typeof media.path, 'string')
  assert.equal(cabeceras.at(-1).Referer, 'https://www.pinterest.com/')
  entorno.enviados.length = 0
  await correr('pinvideo anime', { sender: '5493333333333@s.whatsapp.net' })
  vinoDeTmp(envios('sendVideo')[0][2], `${CDN}/v.mp4`)
})

test('youtube manda la tarjeta y el audio, y respeta el máximo de minutos', async () => {
  falsos.youtube = {
    ytDownload: async (q, tipo) => ({ title: q.includes('largo') ? 'Directo' : 'Canción', author: 'Artista', duration: q.includes('largo') ? '1:20:00' : '3:30', thumbnail: `${CDN}/t.jpg`, quality: tipo === 'audio' ? '128kbps' : '720p', filename: 'cancion.mp3', url: `${CDN}/f.${tipo === 'audio' ? 'mp3' : 'mp4'}` })
  }
  await correr('play nombre de la canción')
  assert.match(envios('sendImage')[0][3].caption, /▶️ \*YOUTUBE\*  ▸  audio/)
  assert.equal(envios('sendAudio')[0][3].fileName, 'cancion.mp3')
  entorno.enviados.length = 0
  const largo = await correr('ytmp3 programa largo', { sender: '5491111111111@s.whatsapp.net' })
  assert.match(largo, /máximo es de 30 minutos/)
  assert.equal(entorno.enviados.length, 0)
  await correr('ytmp4 otra cosa', { sender: '5493333333333@s.whatsapp.net' })
  assert.match(envios('sendVideo')[0][3].caption, /video 720p/)
})

test('mediafire envía el archivo y ofrece el enlace cuando pesa demasiado', async () => {
  falsos.mediafire = { mediafireInfo: async (url) => (url.includes('grande') ? { name: 'juego.zip', size: '900MB', uploaded: '2025-01-01', download: `${CDN}/g.zip` } : { name: 'foto.zip', size: '3.5MB', uploaded: 'N/A', download: `${CDN}/f.zip` }) }
  await correr('mediafire https://www.mediafire.com/file/abc/foto.zip/file')
  const [[, , media, opciones]] = envios('sendDocument')
  vinoDeTmp(media, `${CDN}/f.zip`)
  assert.equal(opciones.fileName, 'foto.zip')
  assert.equal(opciones.mimetype, 'application/zip')
  assert.doesNotMatch(opciones.caption, /N\/A/)
  entorno.enviados.length = 0
  const respuesta = await correr('mf https://www.mediafire.com/file/grande/juego.zip/file', { sender: '5491111111111@s.whatsapp.net' })
  assert.match(respuesta, /Supera el límite/)
  assert.match(respuesta, new RegExp(`${CDN}/g\\.zip`))
  assert.equal(envios('sendDocument').length, 0)
})

test('mediafire avisa con el enlace si WhatsApp no acepta la subida', async () => {
  falsos.mediafire = { mediafireInfo: async () => ({ name: 'a.zip', size: '1MB', uploaded: 'N/A', download: `${CDN}/a.zip` }) }
  entorno.simular.sendDocument = async () => { throw new Error('falló la subida') }
  const respuesta = await correr('mediafire https://www.mediafire.com/file/x/a.zip/file')
  assert.match(respuesta, /No pude subirlo a WhatsApp/)
  assert.deepEqual(entorno.reacciones, ['⏳', '✅'])
})

test('apk busca, recuerda la búsqueda y baja la elegida', async () => {
  const llamadas = []
  falsos.apk = {
    apkSearch: async (q) => [{ name: 'App Uno', developer: 'Dev', pkg: 'com.uno.app', date: '2025-01-01' }, { name: 'App Dos', developer: 'Dev', pkg: 'com.dos.app', date: '2025-02-02' }],
    apkInfo: async (pkg) => { llamadas.push(pkg); return { name: 'App Dos', developer: 'Dev', pkg, version: '1.2', size: '20.5 MB', download: `${CDN}/dos.apk` } }
  }
  const busqueda = await correr('apk app')
  assert.match(busqueda, /1\. App Uno/)
  assert.match(busqueda, /com\.dos\.app/)
  await correr('apk 2')
  assert.deepEqual(llamadas, ['com.dos.app'])
  const [[, , media, opciones]] = envios('sendDocument')
  vinoDeTmp(media, `${CDN}/dos.apk`)
  assert.equal(opciones.fileName, 'App Dos 1.2.apk')
  assert.equal(opciones.mimetype, 'application/vnd.android.package-archive')
  entorno.enviados.length = 0
  await correr('apk com.directo.app', { sender: '5491111111111@s.whatsapp.net' })
  assert.deepEqual(llamadas, ['com.dos.app', 'com.directo.app'])
  const sinBusqueda = await correr('apk 1', { sender: '5493333333333@s.whatsapp.net' })
  assert.match(sinBusqueda, /No tengo una búsqueda reciente/)
})

test('deezer envía la portada con los datos y la vista previa de 30 segundos', async () => {
  const pista = (n, preview) => ({ title: `Tema ${n}`, artist: { name: 'Artista' }, album: { title: 'Álbum', cover_xl: `${CDN}/c${n}.jpg` }, duration: 205, explicit: n === 1, preview, link: `https://www.deezer.com/track/${n}` })
  falsos.deezer = { deezerSearch: async (q) => (q === 'sin' ? [pista(1, null)] : [pista(1, `${CDN}/p1.mp3`), pista(2, `${CDN}/p2.mp3`), pista(3, `${CDN}/p3.mp3`)]) }
  await correr('deezer algo')
  const [[, , , opciones]] = envios('sendImage')
  assert.match(opciones.caption, /vista previa de 30 s/)
  assert.match(opciones.caption, /3:25  ·  🔞 explícita/)
  assert.match(opciones.caption, /▸ Tema 2 — Artista/)
  const [[, , audio, opcionesAudio]] = envios('sendAudio')
  vinoDeTmp(audio, `${CDN}/p1.mp3`)
  assert.match(opcionesAudio.fileName, /vista previa/)
  entorno.enviados.length = 0
  await correr('deezer sin', { sender: '5491111111111@s.whatsapp.net' })
  assert.equal(envios('sendAudio').length, 0)
})

test('el límite de descargas simultáneas no bloquea a los demás comandos', async () => {
  let abiertas = 0
  let maximo = 0
  falsos.tiktok = { tiktokDownload: async () => { abiertas++; maximo = Math.max(maximo, abiertas); await new Promise((r) => setTimeout(r, 30)); abiertas--; return { title: 'x', type: 'video', download: { hd: `${CDN}/a.mp4`, sd: `${CDN}/a.mp4` } } } }
  const usuarios = ['5491000000001', '5491000000002', '5491000000003', '5491000000004', '5491000000005']
  await Promise.all(usuarios.map((u) => correr('tiktok https://www.tiktok.com/@u/video/9', { sender: `${u}@s.whatsapp.net`, espera: 400 })))
  assert.equal(envios('sendVideo').length, 5)
  assert.ok(maximo <= 3, `se llegaron a hacer ${maximo} descargas a la vez`)
})

test('las fichas de descarga usan el icono y el nombre de cada plataforma', () => {
  const texto = ficha({ plataforma: PLATAFORMAS.threads, tipo: 'video', titulo: 'a'.repeat(300), detalles: ['x', false, null] })
  assert.match(texto, /^🧵 \*THREADS\*  ▸  video\n_a+…_\n> x$/)
})
