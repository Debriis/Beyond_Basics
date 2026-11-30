const { fail } = require('../middleware/auth');
const { transitions } = require('./order');
const PAGE_SIZE = 25;

function orderFilters(query) {
  const page = Number(query.page || 1);
  const status = query.status || 'all';
  const type = query.type || 'all';
  const search = query.search || '';
  if (!Number.isInteger(page) || page < 1 || page > 10000 ||
      typeof status !== 'string' || (status !== 'all' && !Object.hasOwn(transitions, status)) ||
      !['all', 'bulk', 'individual'].includes(type) || typeof search !== 'string' || search.length > 100) {
    throw fail(400, 'Check the order search and filters.');
  }
  // PostgREST filter expressions must never receive raw punctuation/operators.
  if (!/^[\p{L}\p{M}\p{N}\s@.+_-]*$/u.test(search)) throw fail(400, 'Search by name, email, phone or order reference.');
  return { page, status, type, search: search.trim() };
}

function searchExpression(search) {
  const pattern = `%${search.replace(/_/g, '\\_')}%`;
  const fields = ['name', 'email', 'phone', 'business'].map(field => `customer->>${field}.ilike.${pattern}`);
  const hex = search.replace(/-/g, '');
  if (/^[0-9a-f]{4,32}$/i.test(hex)) {
    const uuid = value => value.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
    fields.push(`and(id.gte.${uuid(hex.padEnd(32, '0'))},id.lte.${uuid(hex.padEnd(32, 'f'))})`);
  }
  return fields.join(',');
}

function applyFilters(query, filters) {
  if (filters.status !== 'all') query = query.eq('status', filters.status);
  if (filters.type !== 'all') query = query.eq('bulk', filters.type === 'bulk');
  if (filters.search) query = query.or(searchExpression(filters.search));
  return query;
}

async function orderSummary(db) {
  const statuses = Object.keys(transitions);
  const results = await Promise.all(statuses.map(status => db.from('orders').select('id', { count: 'exact', head: true }).eq('status', status)));
  if (results.some(result => result.error || !Number.isSafeInteger(result.count))) throw fail(503, 'Order totals could not be loaded. Please retry.');
  const counts = Object.fromEntries(statuses.map((status, index) => [status, results[index].count]));
  return { counts, total: Object.values(counts).reduce((sum, count) => sum + count, 0) };
}
module.exports = { PAGE_SIZE, orderFilters, searchExpression, applyFilters, orderSummary };
