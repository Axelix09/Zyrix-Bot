// Zyrix Bot © Axelix09
// Scrapers locales (cifrados en luxpack.part*). Sin llamadas a LuxInfinity
// para las rutas portadas; el resto sigue por HTTP.
import { loadPack } from './_luxpack.js';

const BASE = process.env.LUX_API || 'https://luxinfinity.vercel.app';

function construir(ruta, params = {}) {
  const url = new URL(ruta, BASE);
  for (const [clave, valor] of Object.entries(params)) {
    if (valor !== undefined && valor !== null && valor !== '') url.searchParams.set(clave, String(valor));
  }
  return url;
}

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

  const res = await fetch(construir(ruta, params), { signal: AbortSignal.timeout(30000) }).catch((e) => {
    throw new Error(`LuxInfinity no respondió: ${e.message}`);
  });
  const json = await res.json().catch(() => null);
  if (!json?.status) throw new Error(json?.message || `LuxInfinity respondió ${res.status}`);
  return json.data;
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

  const res = await fetch(construir(ruta, params), { signal: AbortSignal.timeout(ms) }).catch((e) => {
    throw new Error(`LuxInfinity no respondió: ${e.message}`);
  });
  const tipo = (res.headers.get('content-type') || '').toLowerCase();
  if (!tipo.startsWith('image/') && !tipo.startsWith('audio/')) {
    const json = await res.json().catch(() => null);
    throw new Error(json?.message || `LuxInfinity respondió ${res.status}`);
  }
  return Buffer.from(await res.arrayBuffer());
}
