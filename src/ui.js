// Cuerpo en sans-serif negrita (𝗮𝗯𝗰) y títulos en negrita serif (𝐀𝐁𝐂),
// un estilo propio distinto al de otros bots.
const ALFABETO = 'abcdefghijklmnopqrstuvwxyz'
const desdeRango = (base) => Object.fromEntries([...ALFABETO].map((letra, i) => [letra, String.fromCodePoint(base + i)]))

const CHICA = desdeRango(0x1d5ee)
const TITULO = desdeRango(0x1d400)

const mapear = (texto, tabla) =>
  [...String(texto).normalize('NFD')].map((c) => tabla[c.toLowerCase()] ?? c).join('').normalize('NFC')

export const chica = (t) => mapear(t, CHICA)
export const fuenteTitulo = (t) => mapear(t, TITULO)

export const negrita = (t) => `*${t}*`
export const cursiva = (t) => `_${t}_`
export const mono = (t) => '```' + t + '```'
export const arroba = (jid) => `@${String(jid).split('@')[0].split(':')[0]}`
export const recortar = (t, n) => (String(t).length > n ? `${String(t).slice(0, n - 1)}…` : String(t))

const PROTEGIDOS = /https?:\/\/\S+|`[^`]*`|@\d[\d:.-]*|(?:^|\s)[%!/$][\w-]+/g
export const conLetras = (texto) => {
  if (texto === undefined || texto === null) return texto
  const reservas = []
  const protegido = (coincidencia) => `\u0000${reservas.push(coincidencia) - 1}\u0000`
  const restaurar = (_, indice) => reservas[Number(indice)] ?? ''
  return String(texto)
    .replace(PROTEGIDOS, protegido)
    .replace(/[A-Za-zÀ-ÿ]+/g, (palabra) => chica(palabra))
    .replace(/\u0000(\d+)\u0000/g, restaurar)
}

export const duracion = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  return [d && `${d}d`, h && `${h}h`, (m || d || h) && `${m}m`, !d && !h && `${s % 60}s`].filter(Boolean).join(' ')
}

// Cada tarjeta usa un marco distinto al anterior para que el bot no se vea repetitivo.
// Se puede fijar uno con ZYRIX_MARCO (japones, doble, sumitsuki, barra, linea, clasico).
const MARCOS = [
  { id: 'japones', titulo: (t) => `「 ${t} 」`, linea: (l) => `・${l}`, cierre: () => '〜'.repeat(11) },
  { id: 'doble', titulo: (t) => `『 ${t} 』`, linea: (l) => `・${l}`, cierre: null },
  { id: 'sumitsuki', titulo: (t) => `【 ${t} 】`, linea: (l) => `─ ${l}`, cierre: null },
  { id: 'barra', titulo: (t) => `▎❖ ${t}`, linea: (l) => `▎${l}`, cierre: null },
  { id: 'linea', titulo: (t) => `─── ❖ ${t} ❖ ───`, linea: (l) => l, cierre: null },
  { id: 'clasico', titulo: (t) => `╭──❖ ${t}`, linea: (l) => `│ ${l}`, cierre: () => '╰──────────────' }
]

const marcoFijo = process.env.ZYRIX_MARCO || ''
let ultimoMarco = -1

const elegirMarco = () => {
  if (marcoFijo) return MARCOS.find((m) => m.id === marcoFijo) ?? MARCOS[0]
  let i = ultimoMarco
  while (i === ultimoMarco) i = Math.floor(Math.random() * MARCOS.length)
  ultimoMarco = i
  return MARCOS[i]
}

export const tarjeta = (titulo, lineas) => {
  const marco = elegirMarco()
  return [
    marco.titulo(negrita(fuenteTitulo(titulo))),
    ...lineas.map((l) => marco.linea(l)),
    marco.cierre?.() ?? null
  ].filter(Boolean).join('\n')
}

export const barra = (pct, largo = 10) => '█'.repeat(Math.round((Math.min(Math.max(pct, 0), 100) / 100) * largo)).padEnd(largo, '░')
