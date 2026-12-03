import fs from 'node:fs'
import { fuenteTitulo } from './ui.js'

const sinColor = () => Boolean(process.env.NO_COLOR)

const truecolor = () => /truecolor|24bit/i.test(process.env.COLORTERM || '')

const nivel256 = (r, g, b) =>
  16 + 36 * Math.round((r / 255) * 5) + 6 * Math.round((g / 255) * 5) + Math.round((b / 255) * 5)

const c = (codigo, texto) => (sinColor() ? texto : `\x1b[${codigo}m${texto}\x1b[0m`)

const rgb = (r, g, b, texto) =>
  sinColor()
    ? texto
    : truecolor()
      ? `\x1b[38;2;${r};${g};${b}m${texto}\x1b[0m`
      : `\x1b[38;5;${nivel256(r, g, b)}m${texto}\x1b[0m`

const DE = [255, 70, 200]
const A = [70, 225, 255]

const gradiente = (texto, i, total) => {
  const t = total <= 1 ? 0 : i / (total - 1)
  const r = Math.round(DE[0] + (A[0] - DE[0]) * t)
  const g = Math.round(DE[1] + (A[1] - DE[1]) * t)
  const b = Math.round(DE[2] + (A[2] - DE[2]) * t)
  return rgb(r, g, b, texto)
}

const degradado = (texto) =>
  [...texto].map((ch, i) => gradiente(ch, i, texto.length)).join('')

const BARRA = '━'.repeat(42)

const version = () => {
  try {
    return JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version
  } catch {
    return '?'
  }
}

const fila = (clave, valor) => `  ${c(90, clave.padEnd(10))}${c(97, valor)}`

export const banner = ({ nombre, prefijos, duenos, mongo }) => {
  const titulo = degradado(fuenteTitulo(nombre))
  const lineas = [
    '',
    `  ${degradado(BARRA)}`,
    '',
    `     ${titulo}${c(90, `   v${version()}`)}`,
    '',
    `  ${degradado(BARRA)}`,
    '',
    fila('PREFIJO', prefijos.join('  ')),
    fila('DUENOS', duenos.length ? duenos.join(', ') : '—'),
    fila('DATOS', mongo ? 'MongoDB' : 'archivos locales'),
    fila('NODE', process.version),
    fila('HORA', new Date().toLocaleTimeString('es-AR')),
    ''
  ]
  console.log(lineas.join('\n'))
}

export const ok = (texto) => console.log(`${c(92, '  ✔')} ${c(97, texto)}`)

export const aviso = (texto) => console.log(`${c(93, '  ⚠')} ${c(93, texto)}`)

export const error = (texto) => console.log(`${c(91, '  ✖')} ${c(97, texto)}`)

export const info = (texto) => console.log(`${c(96, '  ℹ')} ${c(97, texto)}`)
