// Zyrix Bot © Axelix09
import {
  subbotsHabilitados,
  iniciarSubBot,
  pausarSubBot,
  pausarTodos,
  estaActivo,
  tieneSesion,
  totalActivos,
  limiteActivos
} from '../../src/subbots.js'
import { digitos } from '../../src/subbot-registry.js'
import { bot } from '../../src/contexto.js'
import { SUB } from './_control.js'

export default {
  nombres: ['bot', 'serbot'],
  descripcion: 'conectá tu número como sub-bot del bot principal',
  uso: 'on | off',
  espera: 5,
  ...SUB,
  ejecutar: async (m) => {
    const prefijo = bot.config?.prefijos?.[0] || '%'
    const accion = String(m.args[0] || '').toLowerCase()

    if (!['on', 'off'].includes(accion)) {
      return m.reply(`🤖 *SUB-BOT*\n\n> *${prefijo}bot on* — convertí tu número en sub-bot\n> *${prefijo}bot off* — apagá tu sub-bot`)
    }

    if (accion === 'off' && String(m.args[1] || '').toLowerCase() === 'todos') {
      if (m.sock.isSubBot || !bot.isOwner(m)) return m.reply('👑 Solo el dueño del bot principal puede apagar todos.')
      const total = await pausarTodos()
      return m.reply(`⏸️ *SUB-BOTS APAGADOS*\n\n> Se pausaron *${total}* sub-bot(s).\n> El bot principal sigue activo.`)
    }

    if (m.sock.isSubBot) {
      const numero = m.sock.subbotNumero
      if (digitos(m.sender) !== digitos(numero) && !bot.isOwner(m)) {
        return m.reply('👑 Este control es del dueño de ese sub-bot.')
      }
      if (accion === 'on') return m.reply(`✅ *BOT ACTIVO*\n\n> Este sub-bot (+${numero}) ya está encendido.`)
      await m.reply(`⏸️ *BOT OFF*\n\n> Tu sub-bot (+${numero}) se apagó.\n> Encendelo de nuevo desde el bot principal con *${prefijo}bot on*.`)
      return pausarSubBot(numero)
    }

    const pedido = digitos(m.args[1])
    const numero = bot.isOwner(m) && pedido ? pedido : digitos(m.sender)
    if (!/^\d{8,15}$/.test(numero)) {
      return m.reply(`🤖 *SUB-BOT*\n\n> *${prefijo}bot on* — convertí tu número en sub-bot\n> *${prefijo}bot off* — apagá tu sub-bot`)
    }

    if (accion === 'off') {
      if (!estaActivo(numero)) return m.reply(`ℹ️ *BOT OFF*\n\n> El sub-bot (+${numero}) ya estaba apagado.`)
      await pausarSubBot(numero)
      return m.reply(`⏸️ *BOT OFF*\n\n> Se pausó solo el sub-bot (+${numero}).`)
    }

    if (!subbotsHabilitados()) {
      return m.reply('🚫 *SUB-BOTS DESACTIVADOS*\n\n> El dueño desactivó el sistema de sub-bots globalmente.')
    }
    if (m.isGroup) return m.reply('💬 *AL PRIVADO*\n\n> Pedime el sub-bot por mensaje privado para recibir tu código.')
    if (estaActivo(numero)) return m.reply(`ℹ️ *SESIÓN ACTIVA*\n\n> Ya tenés un sub-bot funcionando.\n> Usá *${prefijo}stopbot* para pausarlo.`)
    if (totalActivos() >= limiteActivos()) {
      return m.reply(`❌ *LÍMITE ALCANZADO*\n\n> No se pueden conectar más de *${limiteActivos()}* sub-bots en este servidor.`)
    }

    const reconectando = tieneSesion(numero)
    const aviso = (texto) => m.reply(texto).catch(() => {})
    const entrada = iniciarSubBot(numero, {
      dueno: digitos(m.sender),
      alCodigo: async (codigo) => {
        await aviso('🤖 *SUB-BOT*\n\n> ✦ *Paso 1:* Abrí WhatsApp > Dispositivos vinculados.\n> ✦ *Paso 2:* Tocá *Vincular con el número de teléfono*.\n> ✦ *Paso 3:* Escribí el código de abajo.\n\n> ⏳ El código vence en unos minutos.')
        await aviso('`' + codigo + '`')
      },
      alAbrir: () => aviso(reconectando
        ? '✅ *SUB-BOT ACTIVO*\n\n> Tu sesión guardada ya está operando.'
        : '✅ *CONEXIÓN EXITOSA*\n\n> Tu sub-bot ya está activo 🎉 Te mandé un mensaje a tu chat personal.'),
      alExpirar: () => aviso(`⏳ *TIEMPO AGOTADO*\n\n> No pusiste el código a tiempo. Volvé a usar *${prefijo}bot on*.`),
      alCerrar: (motivo) => aviso(`⚠️ *SESIÓN CERRADA*\n\n> No pude mantener la sesión del sub-bot (+${numero}).\n> Motivo: ${motivo || 'desconocido'}`)
    })

    if (!entrada) return m.reply('😵 *NO DISPONIBLE*\n\n> Ahora no hay memoria suficiente para otro sub-bot. Probá más tarde.')
    return m.reply(reconectando
      ? '♻️ *RECONECTANDO*\n\n> Levantando tu sesión guardada, dame un momento.'
      : `⏳ *PROCESANDO*\n\n> Generando un código de vinculación para +${numero}...`)
  }
}
