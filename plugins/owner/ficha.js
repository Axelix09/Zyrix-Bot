// Zyrix Bot © Axelix09
import { sock } from '../../src/contexto.js'
import { objetivo, fotoPerfil, usuario } from '../../src/util.js'
import { tarjeta } from '../../src/ui.js'
import { OWNER } from './_avanzado.js'

export default {
  nombres: ['ficha', 'whats'],
  reaccion: '🔎',
  ...OWNER,
  descripcion: 'ficha de WhatsApp de un usuario: número, lid, foto y estado',
  uso: 'ficha @user · ficha 51999… · ficha (respondé)',
  ejecutar: async (m) => {
    const quien = objetivo(m)
    if (!quien) return m.reply('Pasá un @usuario, un número o respondé a un mensaje.')

    const [info] = await sock.onWhatsApp(quien).catch(() => [])
    const [foto, estado] = await Promise.all([
      fotoPerfil(sock, quien).catch(() => null),
      sock.fetchStatus(quien).catch(() => null)
    ])

    return m.reply(tarjeta('Ficha de WhatsApp', [
      `📱 Número: ${usuario(quien)}`,
      `✅ En WhatsApp: ${info ? (info.exists ? 'sí' : 'no') : 'no lo pude confirmar'}`,
      `🆔 JID: ${info?.jid || quien}`,
      info?.lid ? `🔗 LID: ${info.lid}` : null,
      `🖼️ Foto: ${foto || 'no la puedo ver'}`,
      `💬 Estado: ${estado?.status || 'privado o sin estado'}`
    ].filter(Boolean)))
  }
}
