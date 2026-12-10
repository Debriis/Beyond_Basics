const { fail } = require('../middleware/auth');
const { orderFilters } = require('./admin-orders');
function overviewFilters(query, now = new Date()) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const fallback = new Date(`${today}T00:00:00Z`); fallback.setUTCDate(fallback.getUTCDate() - 29);
  const from = query.from || fallback.toISOString().slice(0, 10), to = query.to || today;
  const valid = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
  if (!valid(from) || !valid(to) || from > to || (Date.parse(to) - Date.parse(from)) / 86400000 > 365) throw fail(400, 'Choose a valid date range of up to 366 days.');
  const { status, type } = orderFilters(query);
  return { from, to, status, type };
}
module.exports = { overviewFilters };
