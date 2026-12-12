// Zyrix Bot © Axelix09
import { loadPack } from './_luxpack.js';

export async function lux(ruta, params = {}) {
  const pack = await loadPack();
  const local = pack?.rutas?.[ruta];
  if (local) {
    try {
      return await local(pack, params);
    } catch (e) {
      throw new Error(e?.message || 'El scraper local falló');
    }
  }
  throw new Error('Ruta no disponible localmente');
}

export async function luxBin(ruta, params = {}, ms = 60000) {
  const pack = await loadPack();
  const local = pack?.rutasBin?.[ruta];
  if (local) {
    try {
      return await local(pack, params);
    } catch (e) {
      throw new Error(e?.message || 'El scraper local falló');
    }
  }
  throw new Error('Ruta no disponible localmente');
}
