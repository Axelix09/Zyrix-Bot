import { createDecipheriv, scryptSync, hkdfSync } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { brotliDecompressSync } from 'node:zlib';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const META_FILE = path.join(HERE, 'luxpack.json');

let cached = null;

export function derivarClaveFallback() {
  const _b = [0x5a, 0x1f, 0xc3, 0x88, 0x12, 0x7b, 0xe4, 0x39, 0x6d, 0x0a, 0xf2, 0x55, 0x1c, 0x9e, 0x44, 0x70];
  const _hex = '7c4e9a2f1d8b3e60';
  const _pack = JSON.parse(readFileSync(META_FILE, 'utf8'));
  const _saltBuf = Buffer.from(_pack.salt, 'base64');

  const ikm = Buffer.concat([
    Buffer.from(_b),
    Buffer.from(_hex, 'hex'),
    _saltBuf,
  ]);
  const derivado = Buffer.from(hkdfSync('sha256', ikm, Buffer.from('lxpk', 'utf8'), Buffer.from('fallback', 'utf8'), 43));

  const _of = [129, 92, 169, 58, 128, 184, 56, 82, 84, 203, 21, 176, 186, 146, 134, 227, 94, 255, 23, 204, 126, 35, 0, 26, 152, 221, 154, 68, 47, 110, 180, 148, 20, 222, 130, 39, 3, 248, 199, 225, 35, 53, 198];

  const out = Buffer.alloc(43);
  for (let i = 0; i < 43; i++) out[i] = derivado[i] ^ _of[i];
  return out.toString('utf8');
}

export function loadPack() {
  if (!cached) {
    cached = (async () => {
      const clave = process.env.LUX_PACK_KEY || derivarClaveFallback();

      const pack = JSON.parse(readFileSync(META_FILE, 'utf8'));
      const partes = readdirSync(HERE)
        .filter((n) => /^luxpack\.part\d+$/.test(n))
        .sort();
      if (partes.length !== pack.parts) throw new Error('Faltan partes del paquete de scrapers');

      const cifrado = Buffer.from(
        partes.map((n) => readFileSync(path.join(HERE, n), 'utf8').replace(/\s+/g, '')).join(''),
        'base64'
      );
      const llave = scryptSync(clave, Buffer.from(pack.salt, 'base64'), 32);
      const decipher = createDecipheriv('aes-256-gcm', llave, Buffer.from(pack.iv, 'base64'));
      decipher.setAuthTag(Buffer.from(pack.tag, 'base64'));
      const zip = Buffer.concat([decipher.update(cifrado), decipher.final()]);
      const contenido = JSON.parse(brotliDecompressSync(zip).toString('utf8'));

      const dir = path.join(HERE, '..', '..', 'node_modules', `.luxpack-${process.pid}`);
      rmSync(dir, { recursive: true, force: true });
      mkdirSync(dir, { recursive: true });

      for (const [nombre, texto] of Object.entries(contenido.files)) {
        writeFileSync(path.join(dir, nombre), texto);
      }

      const ruta = pathToFileURL(path.join(dir, contenido.entry)).href;
      try {
        return await import(ruta);
      } finally {
        setTimeout(() => rmSync(dir, { recursive: true, force: true }), 10000).unref();
      }
    })();
  }
  return cached;
}
