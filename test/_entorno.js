// Cada test usa una base temporal para no ensuciar los datos reales.
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.ZYRIX_DATABASE ??= mkdtempSync(join(tmpdir(), 'zyrix-test-db-'))
process.env.ZYRIX_OWNERS ??= '5490000000000'
