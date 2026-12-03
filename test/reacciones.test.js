import './_entorno.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { ACCIONES } from '../plugins/reacciones/_acciones.js'
import { GIFS, escena, elegirGif } from '../plugins/reacciones/_reacciones.js'
import { obtenerVideo, archivoCache } from '../plugins/reacciones/_gif.js'
import { CATEGORIAS } from '../plugins/menu/_catalogo.js'
import { crearEntorno } from './helpers.js'

const hayFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0

test('cada acción tiene GIFs y cada grupo de GIFs tiene su acción', () => {
  assert.deepEqual(Object.keys(GIFS).sort(), Object.keys(ACCIONES).sort())
  for (const [clave, lista] of Object.entries(GIFS)) {
    assert.ok(lista.length > 0, `${clave} no tiene GIFs`)
    assert.equal(new Set(lista).size, lista.length, `${clave} tiene GIFs repetidos`)
    assert.ok(lista.every((url) => /^https:\/\/.+\.gif$/i.test(url)), `${clave} tiene una dirección inválida`)
  }
})

test('las frases usan los marcadores que corresponden a cada modo', () => {
  for (const [clave, a] of Object.entries(ACCIONES)) {
    for (const frase of a.con || []) assert.ok(frase.includes('{a}') && frase.includes('{b}'), `${clave}: ${frase}`)
    for (const frase of a.yo || []) assert.ok(frase.includes('{a}') && !frase.includes('{b}'), `${clave}: ${frase}`)
    for (const frase of a.solo || []) assert.ok(frase.includes('{a}') && !frase.includes('{b}'), `${clave}: ${frase}`)
    assert.ok(a.nombres.length > 0 && a.cosa.length === 2, clave)
    if (a.modo === 'con') assert.ok(a.con.length >= 2 && a.yo.length >= 1, clave)
    if (a.modo === 'opcional') assert.ok(a.con.length >= 2 && a.solo.length >= 1, clave)
    if (a.modo === 'solo') assert.ok(a.solo.length >= 1, clave)
  }
})

test('la escena muestra los contadores, usa singular y marca los hitos', () => {
  const normal = escena('hug', '@a', '@b', { par: 3, recibidos: 7, propios: 3 })
  assert.match(normal, /🤗 \*ABRAZO\*/)
  assert.match(normal, /> 🔁 Entre ustedes: 3 abrazos/)
  assert.match(normal, /> 🎁 @b recibió 7 abrazos en total/)
  assert.match(escena('hug', '@a', '@b', { par: 1, recibidos: 1, propios: 1 }), /Entre ustedes: 1 abrazo\n/)
  assert.match(escena('hug', '@a', '@b', { par: 10, recibidos: 12, propios: 10 }), /¡Hito! 10 abrazos entre ustedes/)
})

test('la escena distingue reacciones a uno mismo y reacciones en solitario', () => {
  const propia = escena('hug', '@a', null, { par: 0, recibidos: 0, propios: 2 }, true)
  assert.match(propia, /@a/)
  assert.match(propia, /En total diste 2 abrazos/)
  assert.match(escena('cry', '@a', null, { par: 0, recibidos: 0, propios: 25 }), /¡Hito! 25 llantos/)
})

test('un GIF no se repite enseguida', () => {
  let anterior = null
  for (let i = 0; i < 60; i++) {
    const actual = elegirGif('hug')
    assert.notEqual(actual, anterior)
    anterior = actual
  }
})

test('un GIF se convierte a MP4 compatible con WhatsApp y queda en caché', { skip: !hayFfmpeg }, async () => {
  const carpeta = mkdtempSync(path.join(tmpdir(), 'prueba-gif-'))
  const gif = path.join(carpeta, 'origen.gif')
  const generado = spawnSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', 'testsrc=duration=1:size=161x121:rate=10', gif])
  assert.equal(generado.status, 0)
  const servidor = http.createServer((req, res) => {
    res.setHeader('content-type', 'image/gif')
    res.end(readFileSync(gif))
  })
  await new Promise((resolver) => servidor.listen(0, '127.0.0.1', resolver))
  const url = `http://127.0.0.1:${servidor.address().port}/a.gif`
  try {
    const video = await obtenerVideo(url)
    assert.equal(video.subarray(4, 8).toString(), 'ftyp')
    const mp4 = path.join(carpeta, 'salida.mp4')
    await import('node:fs/promises').then((fs) => fs.writeFile(mp4, video))
    const sonda = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name,width,height,pix_fmt', '-of', 'csv=p=0', mp4])
    if (sonda.status === 0) {
      const [codec, ancho, alto, formato] = sonda.stdout.toString().trim().split(',')
      assert.equal(codec, 'h264')
      assert.equal(formato, 'yuv420p')
      assert.equal(Number(ancho) % 2, 0)
      assert.equal(Number(alto) % 2, 0)
    }
    await new Promise((resolver) => servidor.close(resolver))
    const otraVez = await obtenerVideo(url)
    assert.deepEqual(otraVez, video)
  } finally {
    rmSync(archivoCache(url), { force: true })
    rmSync(carpeta, { recursive: true, force: true })
    if (servidor.listening) servidor.close()
    assert.equal(existsSync(archivoCache(url)), false)
  }
})

test('lo que ve el usuario en las reacciones no menciona GIF', async () => {
  const entorno = await crearEntorno()
  try {
    const visibles = []
    for (const c of entorno.bot.list({ showHidden: true }).filter((x) => x.category === 'reacciones')) visibles.push(c.description, c.usage || '', ...c.names)
    visibles.push(CATEGORIAS.reacciones.resumen, CATEGORIAS.reacciones.ayuda('%'))
    for (const a of Object.values(ACCIONES)) visibles.push(a.descripcion, a.titulo, ...(a.con || []), ...(a.solo || []), ...(a.yo || []))
    visibles.push(await entorno.ejecutar('%reacciones'), await entorno.ejecutar('%menu abrazar'), await entorno.ejecutar('%buscar abraz'))
    assert.deepEqual(visibles.filter((t) => /gif/i.test(t)), [])
  } finally {
    entorno.cerrar()
  }
})
