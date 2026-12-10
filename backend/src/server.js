require('dotenv').config();
const app = require('./app');
const port = Number(process.env.PORT) || 5000;
const { cache } = require('./services/cache');
const { log } = require('./services/log');
const server=app.listen(port, () => log('info','server_started',{port,cacheConfigured:cache.stats().configured}));
server.requestTimeout=30000;server.headersTimeout=15000;server.keepAliveTimeout=5000;
let stopping=false;
function shutdown(signal){
  if(stopping)return;stopping=true;log('info','server_stopping',{signal});
  const deadline=setTimeout(()=>{server.closeAllConnections();process.exit(1);},10000);deadline.unref();
  server.close(async()=>{await cache.close();clearTimeout(deadline);process.exit(0);});
  server.closeIdleConnections();
}
process.on('SIGTERM',()=>shutdown('SIGTERM'));process.on('SIGINT',()=>shutdown('SIGINT'));
