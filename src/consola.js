import fs from 'node:fs'

const ARTE = [
  '███████╗ ██╗   ██╗ ██████╗ ██╗  ██╗ ██╗  ██╗',
  '╚══███╔╝ ╚██╗ ██╔╝ ██╔══██╗╚██╗██╔╝ ╚██╗██╔╝',
  '  ███╔╝   ╚████╔╝ ██████╔╝ ╚███╔╝   ╚███╔╝ ',
  ' ███╔╝     ╚██╔╝  ██╔══██╗ ██╔██╗   ██╔██╗ ',
  '███████╗    ██║   ██║  ██║██╔╝ ██╗ ██╔╝ ██╗',
  '╚═════╝     ╚═╝   ╚═╝  ╚═╝╚═╝  ╚═╝ ╚═╝  ╚═╝'
]

const sinColor = () => Boolean(process.env.NO_COLOR)

const c = (codigo, texto) => (sinColor() ? texto : `\x1b[${codigo}m${texto}\x1b[0m`)

const nivel256 = (r, g, b) =>
  16 + 36 * Math.round((r / 255) * 5) + 6 * Math.round((g / 255) * 5) + Math.round((b / 255) * 5)

const gradiente = (texto, i, total) => {
  const t = total <= 1 ? 0 : i / (total - 1)
  const r = Math.round(255 + (60 - 255) * t)
  const g = Math.round(60 + (230 - 60) * t)
  const b = Math.round(220 + (255 - 220) * t)
  return c(nivel256(r, g, b), texto)
}

const version = () => {
  try {
    return JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version
  } catch {
    return '?'
  }
}

export const banner = ({ nombre, prefijos, duenos, mongo }) => {
  const datos = [
    ['BOT', `${nombre} v${version()}`],
    ['PREFIJO', prefijos.join('  ')],
    ['DUENOS', duenos.length ? duenos.join(', ') : 'sin definir'],
    ['DATOS', mongo ? 'MongoDB' : 'archivos locales'],
    ['NODE', process.version],
    ['HORA', new Date().toLocaleTimeString('es-AR')]
  ]
  const etiqueta = 10
  const ancho = Math.max(...datos.map(([, v]) => etiqueta + v.length))
  const borde = (izq, der) => c(36, izq + '─'.repeat(ancho) + der)
  const salida = ['', ...ARTE.map((l, i) => '  ' + gradiente(l, i, ARTE.length)), '', '  ' + borde('┌', '┐')]
  for (const [clave, valor] of datos) {
    const cuerpo = c(96, clave.padEnd(etiqueta)) + c(97, valor)
    const relleno = ' '.repeat(ancho - etiqueta - valor.length)
    salida.push('  ' + c(36, '│') + cuerpo + relleno + c(36, '│'))
  }
  salida.push('  ' + borde('└', '┘'), '')
  console.log(salida.join('\n'))
}

export const ok = (texto) => console.log(c(92, `  ✔ ${texto}`))

export const aviso = (texto) => console.log(c(93, `  ⚠ ${texto}`))

export const error = (texto) => console.log(c(91, `  ✖ ${texto}`))

export const info = (texto) => console.log(c(96, `  ℹ ${texto}`))
