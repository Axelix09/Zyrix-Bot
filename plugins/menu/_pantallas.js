// Zyrix Bot © Axelix09
import { bot, cfg } from '../../src/contexto.js'
import { duracion, chica } from '../../src/ui.js'
import { totalComandos, buscarComando } from './_catalogo.js'
import { principal, directorio, paginaCategoria, detalle, todoEnTexto } from './_texto.js'
import { botonLista, seccionesComandos } from './_botones.js'
import { IMAGENES, imagenCategoria, enviarTexto, enviarImagenConTexto, enviarInteractivo, conRespaldo, LIMITE_CAPTION } from './_envio.js'

const datos = (m, categorias, p) => ({
  usuario: m.pushName || chica('usuario'),
  nombre: cfg.nombre,
  comandos: totalComandos(m),
  categorias: categorias.length,
  prefijos: cfg.prefijos,
  activo: duracion(Date.now() - bot.startedAt),
  dueno: cfg.duenos[0] ? `wa.me/${cfg.duenos[0]}` : '',
  p
})

// La foto con el texto en el caption es el único formato que WhatsApp entrega siempre: el
// interactivo con la imagen subida no llegaba a algunos clientes. Las categorías van en el texto.
export const enviarPrincipal = (m, categorias, p) => {
  const texto = principal({ ...datos(m, categorias, p), claves: categorias.map((c) => `${c.emoji} ${c.clave}`) })
  return conRespaldo('el menú', () => enviarImagenConTexto(m, IMAGENES.principal, texto), () => enviarTexto(m, texto))
}

export const enviarDirectorio = (m, categorias, p) => {
  const texto = directorio({ ...datos(m, categorias, p), categorias })
  return conRespaldo('el directorio', () => enviarImagenConTexto(m, IMAGENES.directorio, texto), () => enviarTexto(m, texto))
}

export const enviarCategoria = (m, cat, p) => {
  const texto = paginaCategoria({ cat, p })
  // El caption de la imagen se corta en 1024: si la página con descripciones no entra,
  // sale la lista pelada para que la foto y el texto viajen juntos en un solo mensaje.
  const pagina = [...texto].length > LIMITE_CAPTION ? paginaCategoria({ cat, p, largo: 0 }) : texto
  return conRespaldo('la categoría', () => enviarImagenConTexto(m, imagenCategoria(cat.clave), pagina), () => enviarTexto(m, pagina))
}


// El selector de comandos va sin imagen: el interactivo con foto subida no llegaba a algunos
// clientes, y así el texto sí se entrega con la lista de botones.
export const enviarLista = (m, cat, p) => {
  const texto = `${cat.emoji} ${cat.titulo}\n${chica('tocá un comando para ver cómo se usa.')}`
  return conRespaldo('la lista de comandos', () => enviarInteractivo(m, {
    texto,
    botones: [botonLista(`📋 ${chica('comandos')}`, seccionesComandos(cat, cat.comandos, p))]
  }), () => enviarTexto(m, paginaCategoria({ cat, p })))
}

export const enviarTodo = (m, categorias, p) => enviarTexto(m, todoEnTexto({ ...datos(m, categorias, p), categorias }))

export const detalleComando = (m, pedido) => {
  const p = m.prefix || cfg.prefijos[0]
  if (!pedido) return m.reply(`${chica('uso:')} ${p}comando kick`)
  const entrada = buscarComando(m, pedido)
  if (!entrada) return m.reply(`${chica('no existe ese comando')} 🤔`)
  return m.reply(detalle({ entrada, p, espera: entrada.cooldown ?? cfg.cooldown }))
}
