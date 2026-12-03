import './_entorno.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { libro, pista, signo, hallazgo, enfriamiento, ticket, titulo, RAREZA } from '../plugins/economia/_economia.js'
import { cabecera, estrellas, acierto, sinGanador, desafio, venceTiempo, seg } from '../plugins/juegos/_juegos.js'

const filasDelLibro = (texto) => texto.split('```')[1].split('\n')

test('pista dibuja una barra proporcional y respeta los límites', () => {
  assert.equal(pista(0), '▱▱▱▱▱▱▱▱▱▱')
  assert.equal(pista(50), '▰▰▰▰▰▱▱▱▱▱')
  assert.equal(pista(250), '▰▰▰▰▰▰▰▰▰▰')
  assert.equal(pista(-10), '▱▱▱▱▱▱▱▱▱▱')
  assert.equal(pista(3, 6, 6), '▰▰▰▱▱▱')
})

test('el libro contable alinea todas las filas al mismo ancho', () => {
  const texto = libro(titulo('🏦', 'PRUEBA'), [['EN MANO', '10.017'], ['EN BANCO', '0'], ['una etiqueta bastante larga', '1.234.567']], [['TOTAL', '10.017']])
  const filas = filasDelLibro(texto)
  assert.equal(new Set(filas.map((f) => f.length)).size, 1)
  assert.match(filas.at(-1), /^TOTAL ·+ 10\.017$/)
})

test('signo siempre muestra + o - con separador de miles', () => {
  assert.equal(signo(1500), '+1.500')
  assert.equal(signo(-20), '-20')
})

test('el hallazgo muestra la rareza y omite el monto cuando no hubo premio', () => {
  const con = hallazgo({ icono: '⛏️', oficio: 'MINA', escena: 'x', rareza: 'raro', monto: 300, total: 900 })
  assert.match(con, /◆ RARO {3}▲ 🪙 300/)
  assert.match(con, /Saldo ▸ 🪙 900/)
  const sin = hallazgo({ icono: '🎣', oficio: 'PESCA', escena: 'x', rareza: 'vacio', total: 10 })
  assert.ok(sin.includes(RAREZA.vacio))
  assert.ok(!sin.includes('▲'))
})

test('la recarga muestra el avance y el tiempo restante', () => {
  const r = enfriamiento('🎁', 'DIARIO', 3600000, 7200000, 'Ya cobraste hoy.')
  assert.match(r, /▰▰▰▰▰▱▱▱▱▱ {2}50%/)
  assert.match(r, /Disponible en \*1h 0m\*/)
})

test('el ticket antepone la marca de cita a cada línea', () => {
  assert.equal(ticket('T', ['a', 'b']), 'T\n> a\n> b')
})

test('las pantallas de juegos comparten cabecera y resultados', () => {
  assert.equal(cabecera('🧮', 'Mates', '⏱ 20 s'), '🧮 *MATES*  ▸  ⏱ 20 s')
  assert.equal(estrellas(2), '★★☆')
  assert.equal(seg(3250), '3,3')
  assert.match(acierto('5491111111111@s.whatsapp.net', 'Brasilia', 60, 4100), /@5491111111111 la clavó\*? {2}en 4,1 s/)
  assert.match(sinGanador('Brasilia'), /Era ▸ Brasilia/)
  assert.match(venceTiempo('1@s.whatsapp.net', '2@s.whatsapp.net', 100), /Gana @2/)
})

test('el desafío menciona a ambos y le pide aceptar al último participante', () => {
  const r = desafio('⚔️', 'Duelo', [['🥊', '1@s.whatsapp.net'], ['🥊', '2@s.whatsapp.net']], ['En juego ▸ 40'])
  assert.match(r, /> 🥊 @1/)
  assert.match(r, /@2, escribí \*si\* para aceptar/)
})
