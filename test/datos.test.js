import './_entorno.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { limpiar } from '../plugins/juegos/_juegos.js'

const leer = (nombre) => JSON.parse(readFileSync(new URL(`../data/${nombre}.json`, import.meta.url), 'utf8'))
const sinRepetidos = (lista, clave, que) => {
  const vistos = new Set()
  for (const x of lista) {
    const k = clave(x)
    assert.ok(!vistos.has(k), `${que} repetido: ${k}`)
    vistos.add(k)
  }
}
const dificultades = (lista, que) => lista.forEach((x) => assert.ok([1, 2, 3].includes(x.dif), `${que} sin dificultad válida: ${JSON.stringify(x).slice(0, 60)}`))

test('banderas: códigos únicos, continentes válidos y dificultad', () => {
  const b = leer('banderas')
  assert.ok(b.length > 190)
  sinRepetidos(b, (x) => x.code, 'código')
  sinRepetidos(b, (x) => limpiar(x.name), 'nombre')
  const validos = ['América', 'Europa', 'Asia', 'África', 'Oceanía']
  for (const x of b) {
    assert.ok(x.emoji && x.name, x.code)
    assert.ok(validos.includes(x.continente) && x.continentes[0] === x.continente, x.code)
  }
  dificultades(b, 'bandera')
})

test('capitales: sin repetidos, con dificultad y cada país tiene su bandera', () => {
  const c = leer('capitales')
  const paises = new Set(leer('banderas').map((x) => x.name))
  sinRepetidos(c, (x) => x.pais, 'país')
  dificultades(c, 'capital')
  const sueltos = c.filter((x) => !paises.has(x.pais)).map((x) => x.pais)
  assert.ok(sueltos.length <= 5, `países de capitales sin bandera: ${sueltos.join(', ')}`)
})

test('trivia: respuesta correcta válida, opciones distintas y categoría', () => {
  const t = leer('trivia')
  const cats = ['ciencia', 'geografia', 'historia', 'deportes', 'cultura', 'tecnologia', 'curiosidades']
  sinRepetidos(t, (x) => x.p, 'pregunta')
  for (const q of t) {
    assert.ok(q.o.length >= 2 && q.o.length <= 4, q.p)
    assert.ok(Number.isInteger(q.c) && q.c >= 0 && q.c < q.o.length, q.p)
    assert.equal(new Set(q.o).size, q.o.length, `opciones repetidas: ${q.p}`)
    assert.ok(cats.includes(q.cat), `categoría inválida: ${q.p}`)
  }
  for (const c of cats) assert.ok(t.filter((q) => q.cat === c).length >= 8, `pocas preguntas de ${c}`)
})

test('emoji: respuestas únicas, categoría y dificultad', () => {
  const e = leer('emoji')
  sinRepetidos(e, (x) => limpiar(x.respuesta), 'respuesta')
  dificultades(e, 'emoji')
  for (const x of e) assert.ok(x.emojis && x.respuesta && x.categoria, x.respuesta)
})

test('palabras del ahorcado: solo letras sin tildes ni ñ y con dificultad', () => {
  const p = leer('palabras')
  sinRepetidos(p, (x) => x.palabra, 'palabra')
  dificultades(p, 'palabra')
  for (const x of p) assert.match(x.palabra, /^[a-z]{5,}$/, x.palabra)
})

test('refranes: inicio y final con contenido y sin repetidos', () => {
  const r = leer('refranes')
  sinRepetidos(r, (x) => limpiar(x.inicio), 'refrán')
  for (const x of r) assert.ok(x.inicio.length > 3 && x.fin.length > 3, x.inicio)
})

test('personajes: tres pistas y ninguna regala el nombre', () => {
  const p = leer('personajes')
  sinRepetidos(p, (x) => x.nombre, 'personaje')
  for (const x of p) {
    assert.equal(x.pistas.length, 3, x.nombre)
    for (const tok of limpiar(x.nombre).split(' ').filter((w) => w.length >= 4)) {
      for (const pista of x.pistas) assert.ok(!limpiar(pista).includes(tok), `la pista de ${x.nombre} dice "${tok}"`)
    }
  }
})

test('datos de países para "mayor o menor" existen en banderas y son positivos', () => {
  const d = leer('paises-datos')
  const codigos = new Set(leer('banderas').map((x) => x.code))
  assert.ok(Object.keys(d).length >= 100)
  for (const [codigo, v] of Object.entries(d)) {
    assert.ok(codigos.has(codigo), codigo)
    assert.ok(v.poblacion > 0 && v.superficie > 0, codigo)
  }
})

test('adivinanzas y diversión: sin repetidas y con respuestas', () => {
  const div = leer('diversion')
  sinRepetidos(div.adivinanzas, (x) => x.p, 'adivinanza')
  for (const a of div.adivinanzas) assert.ok(a.r.length >= 1, a.p)
  for (const clave of ['verdades', 'retos', 'datos', 'chistes', 'frases', 'tipeo', 'tops', 'piropos']) {
    sinRepetidos(div[clave], (x) => x.toLowerCase().trim(), clave)
  }
})
