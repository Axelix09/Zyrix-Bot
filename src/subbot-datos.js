// Zyrix Bot © Axelix09
import { crearStore } from './store.js'
import { rutaDatabase } from './rutas.js'

const almacen = crearStore(rutaDatabase('subbots.json'))
const ajustes = almacen.datos

// Tope duro de sub-bots simultáneos en este servidor.
export const MAX_SUBBOTS = 15
const LIMITE_ANTERIOR = 3

ajustes.activado ??= true
ajustes.arranqueAuto ??= true
ajustes.maximo = Number(ajustes.maximo) || MAX_SUBBOTS
// El tope viejo (3) no se podía cambiar desde ningún comando, así que subirlo al nuevo
// valor no pisa ninguna elección del dueño.
if (ajustes.maximo === LIMITE_ANTERIOR || ajustes.maximo > MAX_SUBBOTS) ajustes.maximo = MAX_SUBBOTS
ajustes.vinculacionSegundos ??= 300
ajustes.primarios ??= {}
ajustes.sesiones ??= {}
ajustes.excluidos ??= {}

export { ajustes }
export const marcar = almacen.marcar

export const excluirGrupo = (numero, chat) => {
  ajustes.excluidos ??= {}
  const lista = (ajustes.excluidos[numero] ??= [])
  if (!lista.includes(chat)) lista.push(chat)
  marcar()
}

export const incluirGrupo = (numero, chat) => {
  const lista = ajustes.excluidos?.[numero]
  if (!lista?.includes(chat)) return false
  lista.splice(lista.indexOf(chat), 1)
  if (!lista.length) delete ajustes.excluidos[numero]
  marcar()
  return true
}
