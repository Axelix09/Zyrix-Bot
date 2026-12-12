// Zyrix Bot © Axelix09

import { lux } from './_lux.js';

const textoDuracion = (v) => {
  if (v == null) return '-';
  if (typeof v === 'number') {
    const s = Math.round(v);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  }
  return String(v);
};

async function luxYt(query, requestedType) {
  const d = await lux('/api/youtube', { query: String(query || '').trim(), type: requestedType });
  const url = d?.selected?.url || d?.url || d?.download;
  if (!url) throw new Error('No se pudo obtener el enlace de descarga de YouTube.');
  return {
    status: 'ready',
    provider: d.provider || 'local',
    source: 'lux',
    title: d.media?.title || d.title,
    author: d.media?.author || d.author,
    duration: d.media?.duration || d.duration,
    thumbnail: d.media?.thumbnail || d.thumbnail,
    type: requestedType,
    quality: d.selected?.quality || d.media?.quality,
    label: d.selected?.label,
    filename: d.media?.filename,
    url,
    downloadUrl: url,
    formats: Array.isArray(d.qualities) ? d.qualities : []
  };
}

export async function ytDownload(query, type = 'video') {
  const requestedType = type === 'audio' ? 'audio' : 'video';
  return luxYt(query, requestedType);
}

export async function yta(query) {
  return ytDownload(query, 'audio');
}

export async function ytv(query) {
  return ytDownload(query, 'video');
}

export async function ytsearch(query, limit = 10) {
  const results = await lux('/api/search/youtube', { query: String(query || '').trim(), limit });
  const lista = Array.isArray(results) ? results : (results?.results || results?.items || []);
  return lista.map((v) => ({
    title: v.title || v.name || 'Video de YouTube',
    author: v.author?.name || v.channel?.name || v.author || v.channel || 'YouTube',
    duration: textoDuracion(v.duration || v.timestamp),
    thumbnail: v.thumb || v.thumbnail || v.image,
    url: v.url || v.link || (v.id ? `https://youtu.be/${v.id}` : ''),
    views: v.views
  }));
}
