// Zyrix Bot © Axelix09
import { bot } from '../../src/contexto.js'
import { digitos } from '../../src/subbot-registry.js'
import { duenoDe } from '../../src/subbots.js'
import { identidad } from '../../src/util.js'

export const SUB = { categoria: 'subbots' }

export const esDueno = (m, numero) => {
  const quien = digitos(identidad(m.sock, m.sender))
  const alt = m.senderAlt ? digitos(identidad(m.sock, m.senderAlt)) : ''
  const dueno = duenoDe(numero) ? digitos(identidad(m.sock, duenoDe(numero))) : ''
  return quien === digitos(numero) || alt === digitos(numero) || quien === dueno || alt === dueno || bot.isOwner(m)
}

export const numeroPedido = (m) => digitos(m.args[0])
