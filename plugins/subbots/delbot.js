// Zyrix Bot © Axelix09
import { borrarSubBot, estaActivo, listarSesiones } from '../../src/subbots.js'
import { SUB, esDueno, numeroPedido } from './_control.js'

export default {
  nombres: ['delbot', 'borrarbot'],
  descripcion: 'borra la sesión de un sub-bot (logout y elimina archivos)',
  uso: '<numero>',
  soloDueno: true,
  espera: 3,
  ...SUB,
  ejecutar: async (m) => {
    if (m.sock.isSubBot) return m.reply('👤 Este comando va en el bot principal.')
    const numero = numeroPedido(m)
    if (!/^\d{8,15}$/.test(numero)) return m.reply('❓ *FALTA EL NÚMERO*\n\n> Usá: %delbot <numero>')
    const sesion = listarSesiones().find((s) => s.numero === numero)
    if (!sesion && !estaActivo(numero)) return m.reply(`ℹ️ No encuentro ninguna sesión del sub-bot +${numero}.`)
    if (!esDueno(m, numero)) return m.reply('👑 Solo el dueño de ese sub-bot o el dueño del bot puede borrarlo.')
    await borrarSubBot(numero)
    return m.reply(`🗑️ *SUB-BOT BORRADO*\n\n> Cerré la sesión y eliminé los archivos de +${numero}.`)
  }
}
