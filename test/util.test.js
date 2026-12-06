// Zyrix Bot © Axelix09
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  azar, mezclar, entero, dormir, pedirJson, objetivo, usuario, identidad, mismo,
  cantidad, normalizar, fotoPerfil, vaciarFotos, FOTO_DEFECTO, tiempo, hoyLocal
} from '../src/util.js'

test('azar devuelve un elemento de la lista', () => {
  const lista = ['a', 'b', 'c']
  for (let i = 0; i < 50; i++) assert.ok(lista.includes(azar(lista)))
})

test('mezclar conserva todos los elementos y no toca la lista original', () => {
  const original = [1, 2, 3, 4, 5, 6, 7, 8]
  const mezclada = mezclar(original)
  assert.notEqual(mezclada, original)
  assert.deepEqual([...mezclada].sort((a, b) => a - b), original)
  assert.deepEqual(original, [1, 2, 3, 4, 5, 6, 7, 8])
})

test('entero respeta los límites y los incluye', () => {
  const vistos = new Set()
  for (let i = 0; i < 300; i++) {
    const n = entero(3, 5)
    assert.ok(Number.isInteger(n))
    assert.ok(n >= 3 && n <= 5, `${n} fuera de rango`)
    vistos.add(n)
  }
  assert.deepEqual([...vistos].sort(), [3, 4, 5])
  assert.equal(entero(7, 7), 7)
})

test('dormir espera al menos el tiempo pedido', async () => {
  const inicio = Date.now()
  await dormir(30)
  assert.ok(Date.now() - inicio >= 25)
})

test('pedirJson devuelve el JSON y manda el user-agent del bot', async (t) => {
  const original = globalThis.fetch
  let visto
  globalThis.fetch = async (url, opciones) => {
    visto = { url, opciones }
    return { ok: true, status: 200, json: async () => ({ ok: 1 }) }
  }
  t.after(() => { globalThis.fetch = original })

  assert.deepEqual(await pedirJson('https://ejemplo.test/datos'), { ok: 1 })
  assert.equal(visto.url, 'https://ejemplo.test/datos')
  assert.equal(visto.opciones.headers['user-agent'], 'zyrix-bot')
  assert.ok(visto.opciones.signal instanceof AbortSignal)
})

test('pedirJson falla con el status cuando la respuesta no es 2xx', async (t) => {
  const original = globalThis.fetch
  globalThis.fetch = async () => ({ ok: false, status: 503, json: async () => ({}) })
  t.after(() => { globalThis.fetch = original })

  await assert.rejects(pedirJson('https://ejemplo.test/x'), /HTTP 503/)
})

test('pedirJson aborta cuando el servidor no contesta a tiempo', async (t) => {
  const original = globalThis.fetch
  globalThis.fetch = (_url, { signal }) => new Promise((_, rechazar) => {
    signal.addEventListener('abort', () => rechazar(new Error('abortado')))
  })
  t.after(() => { globalThis.fetch = original })

  await assert.rejects(pedirJson('https://ejemplo.test/lento', 10), /abortado/)
})

test('objetivo resuelve menciones, citas y números escritos', () => {
  assert.equal(objetivo({ mentions: ['111@s.whatsapp.net'] }), '111@s.whatsapp.net')
  assert.equal(objetivo({ mentions: [], quoted: { sender: '222@s.whatsapp.net' } }), '222@s.whatsapp.net')
  assert.equal(objetivo({ args: ['+54 9 11 2233-4455'] }), '5491122334455@s.whatsapp.net')
  assert.equal(objetivo({ args: ['1234'] }), null)
  assert.equal(objetivo({}), null)
})

test('usuario limpia el sufijo de dispositivo', () => {
  assert.equal(usuario('5491122334455@s.whatsapp.net'), '5491122334455')
  assert.equal(usuario('123:4@s.whatsapp.net'), '123')
  assert.equal(usuario(''), '')
  assert.equal(usuario(undefined), '')
})

test('identidad prefiere el jid de WhatsApp sobre el lid', () => {
  const sock = { getJidAliases: () => ['123@lid', '123@s.whatsapp.net'] }
  assert.equal(identidad(sock, '123@lid'), '123')
  const sinAlias = { getJidAliases: () => { throw new Error('no') } }
  assert.equal(identidad(sinAlias, '999:2@s.whatsapp.net'), '999')
})

test('mismo compara identidades y tolera datos faltantes', () => {
  const sock = { getJidAliases: (jid) => [jid] }
  assert.equal(mismo(sock, '1@s.whatsapp.net', '1:9@s.whatsapp.net'), true)
  assert.equal(mismo(sock, '1@s.whatsapp.net', '2@s.whatsapp.net'), false)
  assert.equal(mismo(sock, null, '2@s.whatsapp.net'), false)
  assert.equal(mismo(sock, '1@s.whatsapp.net', undefined), false)
})

test('cantidad interpreta todo, mitad, miles y límites', () => {
  assert.equal(cantidad('todo', 250), 250)
  assert.equal(cantidad('ALL', 250), 250)
  assert.equal(cantidad('mitad', 251), 125)
  assert.equal(cantidad('1.234', 5000), 1234)
  assert.equal(cantidad('1,234', 5000), 1234)
  assert.equal(cantidad('2,5', 10), 2)
  assert.equal(cantidad('7', 10), 7)
  assert.equal(cantidad('0', 10), 0)
  assert.equal(cantidad('-5', 10), 0)
  assert.equal(cantidad('nada', 10), 0)
  assert.equal(cantidad('', 10), 0)
  assert.equal(cantidad('todo'), 0)
})

test('normalizar quita acentos y mayúsculas', () => {
  assert.equal(normalizar('Canción ÑANDÚ'), 'cancion nandu')
  assert.equal(normalizar(''), '')
  assert.equal(normalizar(undefined), '')
})

test('tiempo convierte s, m, h y d', () => {
  assert.equal(tiempo('10s'), 10_000)
  assert.equal(tiempo('5m'), 300_000)
  assert.equal(tiempo('2h'), 7_200_000)
  assert.equal(tiempo('1d'), 86_400_000)
  assert.equal(tiempo('10S'), 10_000)
  assert.equal(tiempo(' 3m '), 180_000)
  assert.equal(tiempo('10x'), 0)
  assert.equal(tiempo(''), 0)
})

test('fotoPerfil cae en la imagen por defecto', async () => {
  vaciarFotos()
  assert.equal(await fotoPerfil({ profilePictureUrl: async () => 'https://x.test/a.jpg' }, '1@s.whatsapp.net'), 'https://x.test/a.jpg')
  vaciarFotos()
  assert.equal(await fotoPerfil({ profilePictureUrl: async () => null }, '1@s.whatsapp.net'), FOTO_DEFECTO)
  assert.equal(await fotoPerfil({ profilePictureUrl: async () => 'https://x.test/nunca.jpg' }, '1@s.whatsapp.net'), FOTO_DEFECTO)
  vaciarFotos()
  assert.equal(await fotoPerfil({ profilePictureUrl: async () => { throw new Error('404') } }, '1@s.whatsapp.net'), FOTO_DEFECTO)
})

test('hoyLocal usa la zona pedida y cae al ISO si es inválida', () => {
  assert.match(hoyLocal('America/Argentina/Buenos_Aires'), /^\d{4}-\d{2}-\d{2}$/)
  assert.equal(hoyLocal('Zona/Inexistente'), new Date().toISOString().slice(0, 10))
})
