// Zyrix Bot © Axelix09
import { bot, cfg } from '../../src/contexto.js'
import { normalizar } from '../../src/util.js'
import { negrita, cursiva, chica, fuenteTitulo } from '../../src/ui.js'
import { OWNER } from './_avanzado.js'
import { detalle } from '../menu/_texto.js'

// Las herramientas de payload van primero y con el uso a la vista.
const PAYLOAD = ['crudo', 'limpio', 'reenvio', 'nodos']

const linea = (entrada, p, conUso) =>
  [
    `▸ ${negrita(`${p}${entrada.id}`)}${entrada.description ? ` — ${chica(entrada.description)}` : ''}`,
    ...(conUso && entrada.usage ? [`   ↳ ${cursiva(chica(entrada.usage))}`] : [])
  ].join('\n')

const seccion = (titulo, lineas) => (lineas.length ? `⋆｡ﾟ ── ${fuenteTitulo(titulo)} ── ﾟ｡\n${lineas.join('\n')}` : null)

const delDueno = () => bot.list({ showHidden: true }).filter((e) => e.owner)

const menu = (p) => {
  const todas = delDueno()
  const porId = new Map(todas.map((e) => [e.id, e]))
  const carga = PAYLOAD.map((id) => porId.get(id)).filter(Boolean)
  const resto = todas
    .filter((e) => !PAYLOAD.includes(e.id) && e.id !== 'axl')
    .sort((a, b) => a.id.localeCompare(b.id, 'es'))

  const cabecera = ['╭✧━━━━━━━━━━━━✧╮', `｢ 👑 ${fuenteTitulo('AXL')} · ${chica('arsenal privado')} ｣`, '╰✧━━━━━━━━━━━━✧╯'].join('\n')

  return [
    cabecera,
    `> 🔒 ${negrita('Solo el dueño.')} ${chica('No aparece en el menú normal.')}`,
    `⌗ ${chica(`${todas.length} herramientas`)}`,
    seccion('payload', carga.map((e) => linea(e, p, true))),
    seccion('poder', resto.map((e) => linea(e, p, false))),
    `⌁ ${cursiva(`${chica('detalle y uso:')} ${p}axl <comando>`)}`
  ]
    .filter(Boolean)
    .join('\n\n')
}

export default {
  nombres: ['axl', 'arsenal', 'boveda'],
  reaccion: '👑',
  ...OWNER,
  descripcion: 'menú secreto del dueño con las herramientas de payload y el resto del arsenal',
  uso: 'axl · axl <comando>',
  ejecutar: (m) => {
    const p = m.prefix || cfg?.prefijos?.[0] || '.'
    const pedido = normalizar(m.args?.[0] || '').trim()
    if (!pedido) return m.reply(menu(p))
    const entrada = bot.names.get(pedido)
    if (!entrada) return m.reply(`No existe ${p}${pedido}. Mirá el arsenal con ${p}axl.`)
    return m.reply(detalle({ entrada, p, espera: entrada.cooldown ?? 0 }))
  }
}
