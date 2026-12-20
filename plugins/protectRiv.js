import { readFile } from 'node:fs/promises'
import { randomBytes, createCipheriv } from 'node:crypto'

// Encrypts every imported .riv file at build time so the deployed site never serves a
// plain Rive file. Each file gets its own random AES-256-GCM key, a new one on every build.
// The browser fetches an opaque .bin blob and decrypts it in memory (src/protectedRiv.js);
// the decrypted bytes go straight to the Rive runtime and never get a URL of their own.
export default function protectRiv() {
  let isBuild = false
  return {
    name: 'protect-riv',
    enforce: 'pre',
    configResolved(config) {
      isBuild = config.command === 'build'
    },
    async load(id) {
      const path = id.split('?')[0]
      if (!path.endsWith('.riv')) return null
      this.addWatchFile(path)
      const plain = await readFile(path)
      const key = randomBytes(32)
      const iv = randomBytes(12)
      const cipher = createCipheriv('aes-256-gcm', key, iv)
      const payload = Buffer.concat([iv, cipher.update(plain), cipher.final(), cipher.getAuthTag()])
      // Store the key masked so it doesn't sit in the bundle as one readable string.
      const mask = randomBytes(32)
      const masked = Buffer.from(key.map((b, i) => b ^ mask[i]))
      const k = [masked.toString('base64'), mask.toString('base64')]

      if (isBuild) {
        const ref = this.emitFile({ type: 'asset', name: 'd.bin', source: payload })
        return `export default { u: import.meta.ROLLUP_FILE_URL_${ref}, k: ${JSON.stringify(k)} }`
      }
      // Dev server: inline the encrypted bytes so no plain file is served there either.
      return `export default { d: ${JSON.stringify(payload.toString('base64'))}, k: ${JSON.stringify(k)} }`
    },
  }
}
