import './_entorno.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { cantidad, tiempo, normalizar, usuario, hoyLocal } from '../src/util.js'
import { evaluar } from '../plugins/utilidad/calc.js'
import { calcularEdad } from '../plugins/utilidad/edad.js'
import { crearEntorno } from './helpers.js'

const entorno = await crearEntorno()
test.after(() => entorno.cerrar())
const p = entorno.prefijo

test('cantidad interpreta números, todo y mitad', () => {
  assert.equal(cantidad('1.500', 0), 1500)
  assert.equal(cantidad('todo', 80), 80)
  assert.equal(cantidad('mitad', 81), 40)
  assert.equal(cantidad('-5', 100), 0)
  assert.equal(cantidad('abc', 100), 0)
})

test('tiempo convierte unidades a milisegundos', () => {
  assert.equal(tiempo('10m'), 600000)
  assert.equal(tiempo('2h'), 7200000)
  assert.equal(tiempo('xx'), 0)
})

test('normalizar quita tildes y pasa a minúsculas', () => {
  assert.equal(normalizar('ÁRBOL Ñandú'), 'arbol nandu')
  assert.equal(usuario('5491111111111:12@s.whatsapp.net'), '5491111111111')
})

test('hoyLocal devuelve una fecha ISO', () => {
  assert.match(hoyLocal('America/Argentina/Buenos_Aires'), /^\d{4}-\d{2}-\d{2}$/)
  assert.match(hoyLocal('zona-invalida'), /^\d{4}-\d{2}-\d{2}$/)
})

test('calc respeta la precedencia y las funciones', () => {
  assert.equal(evaluar('2+3*4'), 14)
  assert.equal(evaluar('-2^2'), -4)
  assert.equal(evaluar('2^3^2'), 512)
  assert.equal(evaluar('sqrt(16)+10%3'), 5)
  assert.throws(() => evaluar('process.exit()'))
})

test('calcularEdad cuenta años, meses y días sin dar valores negativos', () => {
  const casos = [
    [new Date(2000, 0, 31), new Date(2024, 2, 1), [24, 1, 1]],
    [new Date(1995, 2, 15), new Date(2024, 2, 15), [29, 0, 0]],
    [new Date(1995, 2, 15), new Date(2024, 2, 14), [28, 11, 28]],
    [new Date(2000, 1, 29), new Date(2023, 1, 28), [22, 11, 30]],
    [new Date(2010, 11, 31), new Date(2011, 0, 1), [0, 0, 1]]
  ]
  for (const [nacimiento, hoy, esperado] of casos) {
    const e = calcularEdad(nacimiento, hoy)
    assert.deepEqual([e.años, e.meses, e.dias], esperado)
    assert.ok(e.dias >= 0 && e.meses >= 0 && e.faltan >= 0)
  }
})

test('primo descompone en factores', async () => {
  assert.match(await entorno.ejecutar(`${p}primo 360`), /2\^3 × 3\^2 × 5/)
  assert.match(await entorno.ejecutar(`${p}primo 97`), /es \*primo\*/)
  assert.match(await entorno.ejecutar(`${p}primo 1`), /Uso/)
})

test('mcd calcula máximo común divisor y mínimo común múltiplo', async () => {
  const r = await entorno.ejecutar(`${p}mcd 12 18 30`)
  assert.match(r, /MCD: \*6\*/)
  assert.match(r, /MCM: \*180\*/)
})

test('color convierte hex a RGB y HSL', async () => {
  const r = await entorno.ejecutar(`${p}color #ff8800`)
  assert.match(r, /#FF8800/)
  assert.match(r, /RGB: 255, 136, 0/)
  assert.match(r, /HSL: 32°, 100%, 50%/)
})

test('rot13, mock y leet transforman texto', async () => {
  assert.match(await entorno.ejecutar(`${p}rot13 Hola`), /Ubyn/)
  assert.match(await entorno.ejecutar(`${p}mock hola mundo`), /hOlA mUnDo/)
  assert.match(await entorno.ejecutar(`${p}leet tesoro`), /7350r0/)
})

test('palindromo detecta frases capicúa', async () => {
  assert.match(await entorno.ejecutar(`${p}palindromo Anita lava la tina`), /Es un palíndromo/)
  assert.match(await entorno.ejecutar(`${p}palindromo hola`), /No es un palíndromo/)
})

test('tabla genera diez filas', async () => {
  const r = await entorno.ejecutar(`${p}tabla 7`)
  assert.match(r, /7 × 10 = 70/)
})

test('faltan valida fechas', async () => {
  assert.match(await entorno.ejecutar(`${p}faltan 31/02`), /no es válida/)
  assert.match(await entorno.ejecutar(`${p}faltan 25/12`), /Faltan|Es hoy/)
})

test('horóscopo es estable durante el día', async () => {
  const a = await entorno.ejecutar(`${p}horoscopo leo`)
  const b = await entorno.ejecutar(`${p}horoscopo leo`)
  assert.equal(a, b)
  assert.match(a, /Leo/)
})

test('menu <comando> muestra el detalle del comando', async () => {
  const r = await entorno.ejecutar(`${p}menu kick`)
  assert.match(r, /🛡️ Moderación/)
  assert.match(r, /\*Requiere\*/)
})
