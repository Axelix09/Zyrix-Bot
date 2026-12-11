// Zyrix Bot © Axelix09
import fs from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'

export const TMP_GLOBAL = join(process.cwd(), 'tmp')

fs.mkdirSync(TMP_GLOBAL, { recursive: true })
process.env.TMPDIR = TMP_GLOBAL
process.env.TEMP = TMP_GLOBAL
process.env.TMP = TMP_GLOBAL

export const rutaTmp = (prefijo = 'archivo', extension = '') =>
  join(TMP_GLOBAL, `zyrix-${prefijo}-${randomUUID()}${extension ? `.${extension.replace(/^\./, '')}` : ''}`)

export const limpiarHuerfanos = () => {
  try {
    for (const entrada of fs.readdirSync(TMP_GLOBAL)) {
      fs.rmSync(join(TMP_GLOBAL, entrada), { recursive: true, force: true })
    }
  } catch {}
}
