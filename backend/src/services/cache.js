const { createClient } = require('redis');
const { createHash, randomUUID } = require('node:crypto');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 32);
const bounded = (value, fallback, min, max) => Number.isFinite(Number(value)) ? Math.min(max, Math.max(min, Number(value))) : fallback;

// Values are disposable. No permissions, checkout prices or transactional writes pass through this cache.
function createCache({ url = process.env.REDIS_URL, namespace = process.env.CACHE_NAMESPACE || 'beyond-basic:production:v1', commandMs = 200, connectMs = 800, clientFactory = createClient } = {}) {
  let client, connecting, retryAt = 0, bypassUntil = 0;
  const inflight = new Map();
  const counters = { hits: 0, misses: 0, errors: 0, bypasses: 0, coalesced: 0, invalidations: 0, lockWaits: 0 };
  const prefix = namespace.replace(/[^a-zA-Z0-9:_-]/g, '').slice(0, 100);
  async function connection() {
    if (!url || Date.now() < retryAt) return null;
    if (client?.isReady) return client;
    if (!connecting) {
      connecting = (async () => {
        const next = clientFactory({ url, disableOfflineQueue: true, commandsQueueMaxLength: 256, socket: { connectTimeout: connectMs, reconnectStrategy: false } });
        next.on('error', () => { counters.errors++; }); // Never log connection strings or upstream errors.
        client = next;
        try { await next.connect(); return next; }
        catch { counters.errors++; retryAt = Date.now() + 5000; if (next.isOpen) next.destroy(); return null; }
        finally { connecting = null; }
      })();
    }
    return connecting;
  }
  async function command(db, name, ...args) {
    let timer;
    try {
      return await Promise.race([
        db.withCommandOptions({ abortSignal: AbortSignal.timeout(commandMs) })[name](...args),
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Cache deadline')), commandMs); }),
      ]);
    } catch {
      counters.errors++; retryAt = Date.now() + 5000;
      if (db.isOpen) db.destroy();
      throw new Error('Cache unavailable');
    } finally { clearTimeout(timer); }
  }
  async function generations(db, tags) {
    const result = [];
    for (const tag of [...new Set(tags)].sort()) {
      const key = `${prefix}:tag:${tag}`;
      let version = await command(db, 'get', key);
      if (!version) {
        await command(db, 'set', key, randomUUID(), { NX: true });
        version = await command(db, 'get', key);
        if (!version) throw new Error('Cache generation unavailable');
      }
      result.push(version);
    }
    return result.join(':');
  }
  async function remember({ resource, scope = 'public', filters = {}, tags = [], ttl = 60 }, load) {
    ttl = bounded(ttl, 60, 1, 900);
    const db = Date.now() < bypassUntil ? null : await connection();
    if (!db) { counters.bypasses++; return load(); }
    let generation;
    try { generation = await generations(db, tags); } catch { counters.bypasses++; return load(); }
    const key = `${prefix}:data:${resource}:${hash([scope, filters, generation])}`;
    if (inflight.has(key)) { counters.coalesced++; return inflight.get(key); }
    async function run() {
      let lock;
      const lockKey = `${key}:lock`, token = randomUUID();
      try {
        const cached = await command(db, 'get', key);
        if (cached !== null) {
          try { const value = JSON.parse(cached); counters.hits++; return value; }
          catch { await command(db, 'del', key); }
        }
        counters.misses++;
        lock = await command(db, 'set', lockKey, token, { NX: true, PX: 2000 });
        if (!lock) {
          counters.lockWaits++;
          for (let i = 0; i < 3; i++) {
            await delay(60);
            const value = await command(db, 'get', key);
            if (value !== null) { counters.hits++; return JSON.parse(value); }
          }
          return load(); // Never wait indefinitely for another worker.
        }
      } catch { counters.bypasses++; return load(); }
      try {
        const value = await load();
        try {
          // A write during the database read must not repopulate an invalidated generation.
          if (generation === await generations(db, tags)) {
            const serialized = JSON.stringify(value);
            if (serialized !== undefined && serialized.length < 2_000_000) await command(db, 'set', key, serialized, { EX: ttl });
          }
        } catch { /* Database success must survive cache failure. */ }
        return value;
      } finally {
        if (lock) try { await command(db, 'eval', "if redis.call('get',KEYS[1])==ARGV[1] then return redis.call('del',KEYS[1]) else return 0 end", { keys: [lockKey], arguments: [token] }); } catch { /* Lock expires. */ }
      }
    }
    const promise = run();
    if (inflight.size < 256) inflight.set(key, promise);
    try { return await promise; } finally { if (inflight.get(key) === promise) inflight.delete(key); }
  }
  async function invalidate(...tags) {
    const db = await connection();
    try {
      if (!db) throw new Error('Cache unavailable');
      for (const tag of new Set(tags)) await command(db, 'set', `${prefix}:tag:${tag}`, randomUUID());
      counters.invalidations++;
    } catch {
      // Fail open after a committed write. Avoid serving a surviving stale value on this worker.
      bypassUntil = Date.now() + 900_000;
    }
  }
  return { remember, invalidate, stats: () => ({ configured: Boolean(url), connected: Boolean(client?.isReady), bypassing: Date.now() < bypassUntil, ...counters }), async close() { if (client?.isOpen) client.destroy(); } };
}
const cache = createCache();
const cacheFor = req => req.app.locals.cache || cache;
module.exports = { createCache, cache, cacheFor, bounded };
