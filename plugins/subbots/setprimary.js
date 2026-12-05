// Zyrix Bot © Axelix09
import { ajustes, marcar } from '../../src/subbot-datos.js'
import { invalidarPolitica } from '../../src/subbot-policy.js'
import { digitos } from '../../src/subbot-registry.js'
import { SUB } from './_control.js'

export default {
  nombres: ['setprimary', 'primario'],
  descripcion: 'elige qué bot responde en este grupo (principal o un sub-bot)',
  uso: '<numero> | ninguno',
  soloGrupo: true,
  soloAdmin: true,
  espera: 3,
  ...SUB,
  ejecutar: async (m) => {
    const valor = String(m.args[0] || '').toLowerCase()

    if (['ninguno', 'off', 'nadie'].includes(valor)) {
      if (ajustes.primarios?.[m.chat]) {
        delete ajustes.primarios[m.chat]
        marcar()
        invalidarPolitica()
      }
      return m.reply('🔓 *SIN BOT FIJO*\n\n> En este grupo vuelve a responder el bot con prioridad por defecto.')
    }

    const numero = digitos(valor)
    if (!/^\d{8,15}$/.test(numero)) {
      return m.reply('❓ *FALTA EL NÚMERO*\n\n> Usá: %setprimary <numero del bot>\n> O %setprimary ninguno para volver al modo automático.')
    }

    ajustes.primarios ??= {}
    ajustes.primarios[m.chat] = numero
    marcar()
    invalidarPolitica()
    return m.reply(`📌 *BOT PRINCIPAL DEL GRUPO*\n\n> Desde ahora responde *wa.me/${numero}*.\n> Con *%setprimary ninguno* volvés al modo automático.`)
  }
}
