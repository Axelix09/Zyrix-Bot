import './_entorno.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { paginar, plural, POR_PAGINA } from '../plugins/menu/_catalogo.js'
import { corto, principal, directorio, paginaCategoria, detalle, partir, porInicial, lineaComando, resultadosBusqueda } from '../plugins/menu/_texto.js'
import { botonesCategoria, botonesDirectorio, seccionesCategorias, seccionesComandos } from '../plugins/menu/_botones.js'

const comando = (nombre, descripcion = `hace ${nombre}`, extra = {}) => ({ names: [nombre], description: descripcion, ...extra })

const categoria = (clave, cantidad, extra = {}) => ({
  clave,
  emoji: '🧰',
  titulo: clave.toUpperCase(),
  resumen: `resumen de ${clave}`,
  comandos: Array.from({ length: cantidad }, (_, i) => comando(`${clave}${String(i).padStart(2, '0')}`)),
  ...extra
})

test('corto recorta en el límite de una palabra', () => {
  assert.equal(corto('hola', 10), 'hola')
  assert.equal(corto('salí de caza cada 45 minutos (la presa grande paga más)', 40), 'salí de caza cada 45 minutos (la presa…')
  assert.ok(corto('palabraextremadamentelargasinespacios', 12).length <= 12)
})

test('paginar respeta los límites y corrige páginas inválidas', () => {
  const lista = Array.from({ length: 40 }, (_, i) => i)
  assert.equal(paginar(lista, 1).items.length, POR_PAGINA)
  assert.equal(paginar(lista, 99).actual, paginar(lista, 99).paginas)
  assert.equal(paginar(lista, -3).actual, 1)
  assert.equal(paginar(lista, 'x').actual, 1)
  assert.deepEqual(paginar([], 1), { actual: 1, paginas: 1, items: [] })
  assert.equal(plural(1, 'comando'), '1 comando')
  assert.equal(plural(2, 'comando'), '2 comandos')
})

test('la pantalla principal resume cantidades y prefijos', () => {
  const t = principal({ usuario: 'Axel', nombre: 'Zyrix Bot', comandos: 262, categorias: 10, prefijos: ['%', '!'], activo: '3h 2m' })
  assert.match(t, /Hola, \*Axel\*/)
  assert.match(t, /\*262 comandos\*/)
  assert.match(t, /\*10 categorías\*/)
  assert.match(t, /Prefijos: % {2}!/)
})

test('el directorio enlaza todas las categorías', () => {
  const cats = [categoria('uno', 3), categoria('dos', 1)]
  const t = directorio({ comandos: 4, categorias: cats, p: '%' })
  assert.match(t, /›  %menu uno/)
  assert.match(t, /›  %menu dos/)
  assert.match(t, /4 comandos/)
})

test('una categoría se pagina y avisa en qué página está', () => {
  const cat = categoria('grande', 40)
  const primera = paginaCategoria({ cat, pagina: 1, p: '%' })
  assert.equal(primera.split('\n').filter((l) => l.startsWith('▸')).length, POR_PAGINA)
  assert.match(primera, /Página 1\/3/)
  const ultima = paginaCategoria({ cat, pagina: 3, p: '%' })
  assert.match(ultima, /Página 3\/3/)
  assert.equal(ultima.split('\n').filter((l) => l.startsWith('▸')).length, 40 - POR_PAGINA * 2)
  assert.doesNotMatch(paginaCategoria({ cat: categoria('chica', 3), pagina: 1, p: '%' }), /Página/)
})

test('las categorías de índice agrupan los comandos por inicial', () => {
  const cat = { ...categoria('gifs', 0), indice: true, ayuda: (p) => `catálogo ${p}reacciones`, comandos: ['abrazar', 'aburrido', 'besar'].map((n) => comando(n)) }
  const t = paginaCategoria({ cat, pagina: 1, p: '%' })
  assert.match(t, /\*A\*  %abrazar  ·  %aburrido/)
  assert.match(t, /\*B\*  %besar/)
  assert.match(t, /catálogo %reacciones/)
  assert.equal(porInicial([comando('zeta')], '!'), '*Z*  !zeta')
})

test('el detalle solo muestra los datos que existen', () => {
  const completo = detalle({ entrada: comando('kick', 'saca a alguien', { names: ['kick', 'sacar'], usage: 'kick @user', group: true, admin: true, category: 'moderacion' }), p: '%', espera: 3 })
  assert.match(completo, /\*%kick\*  ·  🛡️ Moderación/)
  assert.match(completo, /\*Uso\*  %kick @user/)
  assert.match(completo, /\*Alias\*  %sacar/)
  assert.match(completo, /\*Requiere\*  solo grupos · solo admins/)
  assert.match(completo, /\*Espera\*  3 s/)
  const simple = detalle({ entrada: comando('hora', 'fecha y hora', { category: 'utilidad' }), p: '%', espera: 0 })
  assert.doesNotMatch(simple, /Uso|Alias|Requiere|Espera/)
})

test('la búsqueda limita los resultados y cuenta el resto', () => {
  const encontrados = Array.from({ length: 15 }, (_, i) => comando(`ban${i}`))
  const t = resultadosBusqueda({ consulta: 'ban', encontrados, p: '%' })
  assert.match(t, /15 resultados/)
  assert.match(t, /…y 3 más/)
  assert.equal(t.split('\n').filter((l) => l.startsWith('▸')).length, 12)
  assert.match(lineaComando(comando('x', 'a'.repeat(100)), '%'), /…$/)
})

test('partir nunca supera el límite ni pierde contenido', () => {
  const texto = Array.from({ length: 300 }, (_, i) => `bloque ${i} ${'x'.repeat(40)}`).join('\n\n')
  const partes = partir(texto, 1000)
  assert.ok(partes.length > 1)
  assert.ok(partes.every((p) => p.length <= 1000))
  assert.equal(partes.join('\n\n'), texto)
  const largo = partir(Array.from({ length: 200 }, (_, i) => `línea ${i} ${'y'.repeat(30)}`).join('\n'), 500)
  assert.ok(largo.every((p) => p.length <= 500))
})

test('los botones respetan los límites de WhatsApp', () => {
  const cats = Array.from({ length: 10 }, (_, i) => categoria(`c${i}`, 5))
  const secciones = seccionesCategorias(cats, '%')
  assert.ok(secciones.every((s) => s.rows.length <= 10))
  assert.ok(secciones.flatMap((s) => s.rows).every((r) => r.id.startsWith('%menu')))

  const comandos = categoria('c', 18).comandos
  const porComandos = seccionesComandos({ titulo: 'C' }, comandos, '%')
  assert.deepEqual(porComandos.map((s) => s.rows.length), [10, 8])
  assert.ok(porComandos[0].rows[0].id.startsWith('%menu c'))

  const unica = botonesCategoria({ cat: categoria('c', 5), actual: 1, paginas: 1, p: '%' })
  assert.deepEqual(unica.map((b) => b.params.id), ['%menu c lista', '%menu'])
  const media = botonesCategoria({ cat: categoria('c', 40), actual: 2, paginas: 3, p: '%' })
  assert.deepEqual(media.map((b) => b.params.id), ['%menu c 1', '%menu c 3', '%menu'])
  const primera = botonesCategoria({ cat: categoria('c', 40), actual: 1, paginas: 3, p: '%' })
  assert.deepEqual(primera.map((b) => b.params.id), ['%menu c 2', '%menu'])
  assert.ok(media.length <= 3 && primera.length <= 3)
  assert.deepEqual(botonesCategoria({ cat: categoria('i', 3, { indice: true }), actual: 1, paginas: 1, p: '%' }).map((b) => b.params.id), ['%menu'])

  const directorioBotones = botonesDirectorio({ p: '%', canal: 'https://whatsapp.com/channel/x' })
  assert.deepEqual(directorioBotones.map((b) => b.name), ['quick_reply', 'cta_url', 'quick_reply'])
  assert.equal(botonesDirectorio({ p: '%', canal: null }).length, 2)
})
