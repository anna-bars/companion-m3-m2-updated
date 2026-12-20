import { useEffect, useState } from 'react'

// Loads a .riv asset that was encrypted at build time (see plugins/protectRiv.js) and
// returns the decrypted bytes as an ArrayBuffer for useRive({ buffer }).
const cache = new Map()

const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

async function decrypt(asset) {
  const payload = asset.d
    ? fromB64(asset.d)
    : new Uint8Array(await (await fetch(asset.u, { credentials: 'same-origin' })).arrayBuffer())
  const masked = fromB64(asset.k[0])
  const mask = fromB64(asset.k[1])
  const raw = masked.map((b, i) => b ^ mask[i])
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt'])
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: payload.subarray(0, 12) }, key, payload.subarray(12))
}

export function loadRiv(asset) {
  if (!cache.has(asset)) {
    const p = decrypt(asset)
    p.catch(() => cache.delete(asset))
    cache.set(asset, p)
  }
  // Hand out a copy so the runtime can't detach the cached buffer.
  return cache.get(asset).then((buf) => buf.slice(0))
}

// Returns { buffer, error }. buffer is null until the file is decrypted.
export function useRivBuffer(asset) {
  const [state, setState] = useState({ buffer: null, error: null })
  useEffect(() => {
    let alive = true
    setState({ buffer: null, error: null })
    loadRiv(asset).then(
      (buffer) => alive && setState({ buffer, error: null }),
      (error) => alive && setState({ buffer: null, error }),
    )
    return () => { alive = false }
  }, [asset])
  return state
}
