import './_entorno.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { enlazar } from '../src/contexto.js'
import { saldo } from '../src/economia.js'
import { premiar, reloj, tablaSemana, semanaLocal } from '../src/juegos.js'
import { elegir, distancia, casi, mascara, pedirRevancha } from '../plugins/juegos/_juegos.js'
import { jugar, analizar } from '../plugins/juegos/_motor.js'

// Entorno controlado: reloj virtual y mensajes preparados para cada prueba.
const real = Date.now
let t = 0
let guion = []
const salida = []

const sock = {
  getJidAliases: (jid) => [jid],
  sendText: async (_chat, texto) => salida.push(String(texto)),
  waitForMessage: async (pred, ms) => {
    const limite = t + ms
    while (guion.length) {
      const ev = guion[0]
      if (ev.at > limite) break
      guion.shift()
      const msg = { chat: ev.chat || 'sala@g.us', sender: ev.sender || 'u1@s.whatsapp.net', fromMe: false, text: ev.text }
      if (pred(msg)) {
        t = Math.max(t, ev.at)
        return msg
      }
    }
    t = limite
    return null
  }
}
enlazar({ sock, config: {}, parse: () => null })

const iniciar = (eventos = []) => {
  t = 1_000_000
  Date.now = () => t
  salida.length = 0
  guion = eventos.map((e) => ({ ...e, at: t + e.en }))
}
const m = (args = [], sender = 'u1@s.whatsapp.net') => ({ chat: 'sala@g.us', sender, args, reply: async (x) => salida.push(String(x)), say: async (x) => salida.push(String(x)) })
const todo = () => salida.join('\n')

test.after(() => {
  Date.now = real
})

// Funciones auxiliares del motor.
test('distancia y "casi": una letra de diferencia cuenta, tres no', () => {
  assert.equal(distancia('argentina', 'argentna'), 1)
  assert.ok(casi('argentna', ['argentina']))
  assert.ok(!casi('arg', ['argentina']))
  assert.ok(!casi('bolivia', ['argentina']))
  assert.ok(!casi('peru', ['peru']), 'las respuestas cortas no tienen "casi"')
})

test('mascara revela la inicial de cada palabra y, en nivel 2, algunas letras más', () => {
  assert.equal(mascara('Costa Rica', 1), 'C _ _ _ _   R _ _ _')
  assert.equal(mascara('Costa Rica', 2), 'C _ _ t _   R _ _ a')
})

test('analizar separa rondas, dificultad y el resto', () => {
  assert.deepEqual(analizar(['5', 'DIFÍCIL', 'peliculas']), { rondas: 5, dif: 3, resto: ['peliculas'] })
  assert.equal(analizar(['99']).rondas, 10, 'las rondas tienen tope')
  assert.deepEqual(analizar([]), { rondas: 1, dif: 0, resto: [] })
})

test('elegir no repite lo reciente', () => {
  const lista = ['a', 'b', 'c', 'd', 'e', 'f']
  const salieron = Array.from({ length: 5 }, () => elegir('test:sin-repetir', lista, 5))
  assert.equal(new Set(salieron).size, 5)
})

// Límites diarios y ranking semanal.
test('tope diario: se paga hasta el tope y después solo suma puntos', () => {
  reloj.ahora = () => new Date('2026-11-18T15:00:00Z')
  const a = premiar('tope@g.us', 'topeuser', 'bandera', 300)
  assert.equal(a.pagado, 300)
  const b = premiar('tope@g.us', 'topeuser', 'bandera', 300)
  assert.equal(b.pagado, 200)
  assert.ok(b.topeado)
  const c = premiar('tope@g.us', 'topeuser', 'bandera', 100)
  assert.equal(c.pagado, 0)
  assert.equal(saldo('topeuser'), 500)
  const otro = premiar('tope@g.us', 'topeuser', 'capital', 100)
  assert.equal(otro.pagado, 100, 'el tope es por juego')
  assert.equal(tablaSemana('tope@g.us')[0][1].aciertos, 4, 'los puntos siguen sumando con el tope')
  // Al cambiar el día vuelve a tener saldo disponible.
  reloj.ahora = () => new Date('2026-11-19T15:00:00Z')
  assert.equal(premiar('tope@g.us', 'topeuser', 'bandera', 50).pagado, 50)
})

test('cierre semanal: paga a los tres primeros y reinicia la tabla', () => {
  const chat = 'semana@g.us'
  reloj.ahora = () => new Date('2026-11-18T15:00:00Z') // miércoles
  assert.equal(semanaLocal(), '2026-11-16')
  for (let i = 0; i < 4; i++) premiar(chat, 'primero', 'ordena', 0)
  for (let i = 0; i < 3; i++) premiar(chat, 'segundo', 'ordena', 0)
  premiar(chat, 'ultimo', 'ordena', 0) // Un punto no alcanza para entrar al ranking.
  const antes = saldo('primero')
  reloj.ahora = () => new Date('2026-11-23T15:00:00Z') // lunes siguiente
  const r = premiar(chat, 'tercero', 'ordena', 0)
  assert.equal(r.cierre.semana, '2026-11-16')
  assert.deepEqual(r.cierre.filas.map((f) => [f.id, f.premio]), [['primero', 300], ['segundo', 150]])
  assert.equal(saldo('primero'), antes + 300)
  assert.equal(tablaSemana(chat).length, 1, 'la tabla arranca de cero')
  assert.equal(premiar(chat, 'tercero', 'ordena', 0).cierre, null, 'el cierre se paga una sola vez')
})

// Reglas principales del motor.
const SPEC = {
  id: 'prueba',
  nombre: 'Prueba',
  icono: '🧪',
  premio: 60,
  segundos: 24,
  items: [{ pais: 'Argentina', dif: 2 }],
  enunciado: () => 'enunciado',
  respuestas: (x) => [x.pais],
  mostrar: (x) => x.pais,
  pistas: (x) => [`empieza con ${x.pais[0]}`]
}

test('motor: "casi" avisa y deja reintentar; la pista baja el premio y la dificultad lo sube', async () => {
  reloj.ahora = () => new Date('2026-11-19T15:00:00Z')
  iniciar([{ en: 1000, text: 'argentna' }, { en: 15000, text: 'Argentina' }])
  const antes = saldo('u1')
  await jugar(m(), SPEC)
  const out = todo()
  assert.match(out, /🔥 @/, 'avisa que estuvo cerca')
  assert.match(out, /empieza con A/)
  // La pista reduce el premio y, al tardar más de diez segundos, no hay bonus.
  assert.equal(saldo('u1') - antes, 63)
})

test('motor: respuesta rápida suma bonus y la racha en el mismo chat suma +10 %', async () => {
  reloj.ahora = () => new Date('2026-11-19T15:00:00Z')
  const spec = { ...SPEC, id: 'rapido', pistas: undefined, items: [{ pais: 'Brasil' }], segundos: 20 }
  iniciar([{ en: 2000, text: 'brasil', sender: 'u9@s.whatsapp.net' }])
  let antes = saldo('u9')
  await jugar(m([], 'u9@s.whatsapp.net'), spec)
  assert.equal(saldo('u9') - antes, 60 + 15, 'base 60 + 25 % por rapidez (<5 s)')
  iniciar([{ en: 2000, text: 'brasil', sender: 'u9@s.whatsapp.net' }])
  antes = saldo('u9')
  await jugar(m([], 'u9@s.whatsapp.net'), spec)
  assert.equal(saldo('u9') - antes, 66 + 15, 'racha x2: +10 %')
})

test('motor: sin respuesta se termina el tiempo y se corta la racha', async () => {
  iniciar([])
  const antes = saldo('u1')
  await jugar(m(), { ...SPEC, id: 'nadie', pistas: undefined })
  assert.match(todo(), /⌛/)
  assert.equal(saldo('u1'), antes)
})

test('motor: con opciones, quien se equivoca queda afuera de la ronda', async () => {
  const spec = {
    id: 'opcion',
    nombre: 'Opción',
    icono: '⚖️',
    premio: 40,
    segundos: 15,
    casi: false,
    items: [{ id: 'x' }],
    enunciado: () => '1 o 2',
    respuestas: () => ['2'],
    opciones: () => ['1', '2'],
    mostrar: () => 'dos'
  }
  iniciar([
    { en: 1000, text: '1', sender: 'u2@s.whatsapp.net' },
    { en: 2000, text: '2', sender: 'u2@s.whatsapp.net' }, // Ese jugador ya salió y no vuelve a contar.
    { en: 3000, text: '2', sender: 'u3@s.whatsapp.net' }
  ])
  const antes = saldo('u3')
  await jugar(m(), spec)
  assert.ok(saldo('u3') > antes)
  assert.equal(saldo('u2'), 0)
  assert.match(todo(), /❌/)
})

test('motor: un solo juego por chat a la vez', async () => {
  iniciar([{ en: 5000, text: 'argentina' }])
  const primera = jugar(m(), { ...SPEC, id: 'a', pistas: undefined })
  const segunda = m()
  await jugar(segunda, { ...SPEC, id: 'b', pistas: undefined })
  await primera
  assert.match(todo(), /Ya hay un juego en curso/)
})

// Revancha.
test('revancha: hace falta que los dos la pidan', async () => {
  const j = ['u1@s.whatsapp.net', 'u2@s.whatsapp.net']
  iniciar([{ en: 1000, text: 'revancha', sender: j[0] }, { en: 2000, text: 'Revancha', sender: j[1] }])
  assert.equal(await pedirRevancha('sala@g.us', j), true)
  iniciar([{ en: 1000, text: 'revancha', sender: j[0] }])
  assert.equal(await pedirRevancha('sala@g.us', j), false)
})
