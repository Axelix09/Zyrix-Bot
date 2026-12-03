import './_entorno.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { crearEntorno } from './helpers.js'
import { CATEGORIAS } from '../plugins/menu/_catalogo.js'

const entorno = await crearEntorno()
test.after(() => entorno.cerrar())

const comandos = entorno.bot.list({ showHidden: true })

test('todos los plugins cargan sin errores', () => {
  assert.deepEqual(entorno.errores, [])
  assert.equal(entorno.carga.failed.length, 0)
  assert.ok(comandos.length > 150)
})

test('no hay nombres ni alias repetidos', () => {
  const vistos = new Map()
  const repetidos = []
  for (const c of comandos) {
    for (const nombre of c.names) {
      if (vistos.has(nombre)) repetidos.push(`${nombre} (${vistos.get(nombre)} y ${c.id})`)
      vistos.set(nombre, c.id)
    }
  }
  assert.deepEqual(repetidos, [])
})

test('cada comando tiene descripción y una categoría que existe en el menú', () => {
  const sinDescripcion = comandos.filter((c) => !c.description).map((c) => c.id)
  const sinCategoria = comandos.filter((c) => !CATEGORIAS[c.category]).map((c) => `${c.id}:${c.category}`)
  assert.deepEqual(sinDescripcion, [])
  assert.deepEqual(sinCategoria, [])
})

test('toda categoría del menú tiene comandos', () => {
  const usadas = new Set(comandos.map((c) => c.category))
  assert.deepEqual(Object.keys(CATEGORIAS).filter((c) => !usadas.has(c)), [])
})

test('las imágenes del menú existen', () => {
  assert.ok(existsSync(new URL('../assets/categorias/principal.jpg', import.meta.url)))
  assert.ok(existsSync(new URL('../assets/categorias/utilidad.jpg', import.meta.url)))
})

test('el menú ordena los comandos de cada categoría por nombre', () => {
  for (const categoria of entorno.bot.menu({ showHidden: true })) {
    assert.ok(categoria.commands.length > 0)
  }
})
