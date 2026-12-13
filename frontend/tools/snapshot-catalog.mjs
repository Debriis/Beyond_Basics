import { loadEnv } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import { publicCatalog } from '../shared/publicCatalog.ts'
import { apiBase } from '../src/utils/apiBase.ts'

const env = loadEnv('production', process.cwd(), 'VITE_')
const base = new URL(apiBase(env.VITE_API_URL))
if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash) throw new Error('A public HTTPS API URL is required.')
// Deployment can wait for a cold origin; storefront visitors must not have to.
const response = await fetch(`${base.href.replace(/\/$/,'')}/catalog`, {
  headers:{Accept:'application/json'}, signal:AbortSignal.timeout(90_000), redirect:'error',
})
if (!response.ok) throw new Error(`Cannot prepare the real catalogue snapshot (HTTP ${response.status}). Previous deployment remains live.`)
const {data} = await response.json()
const snapshot = {data:publicCatalog(data),generatedAt:new Date().toISOString()}
await mkdir('public',{recursive:true})
await writeFile('public/catalog-snapshot.json',`${JSON.stringify(snapshot)}\n`)
console.log(`Prepared public catalogue snapshot: ${snapshot.data.products.length} products; ${snapshot.generatedAt}.`)
