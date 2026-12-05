// Zyrix Bot © Axelix09
import { crearStore } from './store.js'
import { rutaDatabase } from './rutas.js'

const almacen = crearStore(rutaDatabase('subbots.json'))
const ajustes = almacen.datos

ajustes.activado ??= true
ajustes.arranqueAuto ??= true
ajustes.maximo ??= 3
ajustes.vinculacionSegundos ??= 300
ajustes.primarios ??= {}
ajustes.sesiones ??= {}

export { ajustes }
export const marcar = almacen.marcar
