const { test } = require('node:test');
const assert = require('node:assert/strict');
const { orderFilters, searchExpression, orderSummary } = require('../src/services/admin-orders');

test('admin search rejects PostgREST operators and unsupported filters', () => {
  for (const search of ['x),status.eq.completed', '"admin"', 'x\\y', ['one', 'two'], 'x'.repeat(101)]) {
    assert.throws(() => orderFilters({ search }), { status: 400 });
  }
  for (const query of [{ page: '1.5' }, { page: '-1' }, { status: 'paid' }, { type: 'unknown' }]) assert.throws(() => orderFilters(query), { status: 400 });
  assert.deepEqual(orderFilters({ search: '  Mridul +91  ', type: 'bulk', status: 'ready', page: '2' }), { search: 'Mridul +91', type: 'bulk', status: 'ready', page: 2 });
  assert.match(searchExpression('20000000'), /and\(id.gte.20000000-0000-0000-0000-000000000000,id.lte.20000000-ffff-ffff-ffff-ffffffffffff\)/);
  assert.match(searchExpression('a_b@example.test'), /a\\_b@example.test/);
});

test('dashboard counts use exact database totals rather than a capped row sample', async () => {
  const values = { new: 1400, accepted: 12, in_production: 8, ready: 3, completed: 2400, declined: 7, cancelled: 4 };
  const db = { from(table) { assert.equal(table, 'orders'); return { select(_fields, options) { assert.deepEqual(options, { count: 'exact', head: true }); return { async eq(_key, status) { return { count: values[status], error: null }; } }; } }; } };
  const summary = await orderSummary(db);
  assert.deepEqual(summary.counts, values); assert.equal(summary.total, 3834);
  const broken = { from() { return { select() { return { eq() { return Promise.resolve({ count: null, error: { message: 'unavailable' } }); } }; } }; } };
  await assert.rejects(orderSummary(broken), { status: 503 });
});
