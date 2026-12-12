// Zyrix Bot © Axelix09
import { pausarSubBot, estaActivo, listaActivos } from '../../src/subbots.js'
import { bot } from '../../src/contexto.js'
import { SUB, esDueno, numeroPedido } from './_control.js'

export default {
  nombres: ['stopbot', 'pausarbot'],
  reaccion: '⏹️',
  descripcion: 'pausa un sub-bot sin borrar su sesión',
  uso: '<numero>',
  espera: 3,
  ...SUB,
  ejecutar: async (m) => {
    let numero = numeroPedido(m)
    if (m.sock.isSubBot && !numero) numero = m.sock.subbotNumero
    if (!numero) {
      const propio = listaActivos().find((n) => esDueno(m, n))
      if (propio) numero = propio
    }
    if (!/^\d{8,15}$/.test(numero)) return m.reply('ℹ️ No tenés un sub-bot activo para pausar.')
    if (m.sock.isSubBot && numero !== m.sock.subbotNumero && !bot.isOwner(m)) {
      return m.reply('🚧 *NO CORRESPONDE*\n\n> Desde un sub-bot solo podés pausar el tuyo.\n> Los demás los gestiona el dueño del bot principal.')
    }
    if (!estaActivo(numero)) return m.reply(`ℹ️ El sub-bot +${numero} no está corriendo.`)
    if (!esDueno(m, numero)) return m.reply('👑 Solo el dueño de ese sub-bot o el dueño del bot puede pausarlo.')
    await pausarSubBot(numero)
    return m.reply(`⏸️ *SUB-BOT PAUSADO*\n\n> +${numero} quedó apagado; su sesión queda guardada.`)
  }
}
