// Zyrix Bot © Axelix09
// Scrapers locales (cifrados en luxpack.part*). Sin llamadas a LuxInfinity
// para las rutas que ya están portadas; el resto sigue por HTTP.
import { loadPack } from './_luxpack.js';

const BASE = process.env.LUX_API || 'https://luxinfinity.vercel.app';

const rutas = {
  '/api/aptoide/search': (pack, p) => pack.aptoideSearch(string(p.query), numero(p.limit, 10)),
  '/api/aptoide/info': (pack, p) => pack.aptoideInfo(string(p.query)),
  '/api/threads': (pack, p) => pack.threadsDownload(string(p.url)),
  '/api/search/deezer': (pack, p) => pack.deezerFind(string(p.query), numero(p.limit, 10)),
  '/api/deezer': (pack, p) => pack.deezerTrack(string(p.query)),
  '/api/mediafire': (pack, p) => pack.mediafireInfo(string(p.url)),
  '/api/twitter': (pack, p) => pack.twtDownload(string(p.url)),
  '/api/gdrive': (pack, p) => pack.gdriveInfo(string(p.url)),
  '/api/facebook': (pack, p) => pack.fgetDownload(string(p.url)),
  '/api/ig': (pack, p) => pack.igDownload(string(p.url)),
  '/api/tools/stalk/ig': (pack, p) => pack.igStalk(string(p.username)),
  '/api/tiktok': (pack, p) => pack.tiktokDownload(string(p.url)),
  '/api/search/tiktok': (pack, p) => pack.tiktokSearch(string(p.query), numero(p.limit, 10)),
  '/api/tools/stalk/tiktok': (pack, p) => pack.tiktokStalk(string(p.username)),
  '/api/search/pinterest': (pack, p) => pack.pinsearch(string(p.query), numero(p.limit, 50)),
  '/api/search/giphy': (pack, p) => pack.giphy(string(p.query), numero(p.limit, 5)),
  '/api/tools/lyrics': (pack, p) => pack.getLyrics(string(p.query)),
  '/api/search/youtube': (pack, p) => pack.ytsearch(string(p.query), numero(p.limit, 10)),
  '/api/an1/search': (pack, p) => pack.an1Search(string(p.query), numero(p.limit, 10)),
  '/api/an1/download': (pack, p) => pack.an1Download(string(p.query)),
  '/api/nsfw/nhentai/search': (pack, p) => pack.nhSearch(string(p.query))
};

function string(valor) {
  if (valor === undefined || valor === null) return '';
  return String(valor);
}

function numero(valor, porDefecto) {
  const n = Number(valor);
  return Number.isFinite(n) && n > 0 ? n : porDefecto;
}

function construir(ruta, params = {}) {
  const url = new URL(ruta, BASE);
  for (const [clave, valor] of Object.entries(params)) {
    if (valor !== undefined && valor !== null && valor !== '') url.searchParams.set(clave, String(valor));
  }
  return url;
}

export async function lux(ruta, params = {}) {
  const local = rutas[ruta];
  if (local) {
    try {
      return await local((await loadPack()), params);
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
