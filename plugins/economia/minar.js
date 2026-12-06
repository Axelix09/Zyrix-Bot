// Zyrix Bot © Axelix09
import { sumar, espera, saldo, pagaDe, enfriamientoDe, regalarItem, escudos } from '../../src/economia.js'
import { azar, entero } from '../../src/util.js'
import { chica } from '../../src/ui.js'
import { CAT, HORA, yo, hallazgo, enfriamiento, trasRejas } from './_economia.js'

const SUELTA = ['escudo', 'boost', 'vip']

export default {
  nombres: ['minar', 'mine'],
  ...CAT,
  descripcion: 'minar cada 20 minutos (a veces sale una gema con tesoro)',
  ejecutar: (m) => {
    const rejas = trasRejas(m, '⛏️', 'MINA')
    if (rejas) return m.reply(rejas)
    const id = yo(m)
    const descanso = enfriamientoDe(id, HORA / 3)
    const faltan = espera(id, 'minado', descanso)
    if (faltan) return m.reply(enfriamiento('⛏️', 'MINA', faltan, descanso, 'Te falta descansar los brazos.'))
    if (Math.random() < 0.12) {
      const clave = azar(SUELTA)
      const item = Math.random() < 0.25 ? regalarItem(id, clave) : null
      if (item) {
        return m.reply(`${hallazgo({ icono: '⛏️', oficio: 'MINA', escena: `💎 Una veta brillante: dentro había un ${item.nombre}!`, rareza: 'epico', total: saldo(id) })}\n${item.icono} ${chica(item.detalle)}${clave === 'escudo' ? chica(` (tenés ${escudos(id)})`) : ''}`)
      }
      const gema = pagaDe(id, entero(250, 400))
      const total = sumar(id, gema)
      return m.reply(hallazgo({ icono: '⛏️', oficio: 'MINA', escena: '💎 Una veta brillante: ¡encontraste una gema!', rareza: 'raro', monto: gema, total }))
    }
    const paga = pagaDe(id, entero(25, 90))
    const total = sumar(id, paga)
    return m.reply(hallazgo({ icono: '⛏️', oficio: 'MINA', escena: 'Picaste piedra hasta sacar algo de mineral.', rareza: 'comun', monto: paga, total }))
  }
}
