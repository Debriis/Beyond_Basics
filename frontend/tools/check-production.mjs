import { loadEnv } from 'vite'
import { assertPublicEnvironment, productionChecks } from './production-config.ts'
const env = loadEnv('production', process.cwd(), 'VITE_')
assertPublicEnvironment(env)
const checks = productionChecks(env)
for (const check of checks) console.log(`${check.ready ? 'READY' : 'MISSING'} ${check.name}${check.ready ? '' : ': ' + check.message}`)
if (checks.some(check => !check.ready)) process.exitCode = 1
