// Zyrix Bot © Axelix09
import { lux } from './_lux.js'

export async function spotifyTrack(url) {
  const data = await lux('/api/spotify', { url })
  if (!data?.mp3) throw new Error('Spotify no devolvio audio para este enlace.')
  return data
}
