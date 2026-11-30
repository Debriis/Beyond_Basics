require('dotenv').config({ quiet: true });
const { productionConfiguration } = require('../src/config/production');
const checks = productionConfiguration(process.env);
for (const check of checks) console.log(`${check.ready ? 'READY' : 'MISSING'} ${check.name}${check.ready ? '' : ': ' + check.message}`);
console.log('Configuration check only. This does not verify CAPTCHA, email delivery, admin membership or live database access.');
if (checks.some(check => !check.ready)) process.exitCode = 1;
