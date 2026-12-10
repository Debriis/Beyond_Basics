const { fail } = require('../middleware/auth');
const MAX_AMOUNT = 50_000_000_000_000;
const moneyKeys = ['unitRevenue','manufacturing','packaging','additional'];
function amount(value, max = MAX_AMOUNT) {
  if (value === null) return null;
  if (!Number.isSafeInteger(value) || value < 0 || value > max) throw fail(400, 'Amounts must be non-negative whole paise, or left unknown.');
  return value;
}
function revision(value) { if (!Number.isInteger(value) || value < -1) throw fail(400, 'Invalid financial revision.'); return value; }
function reason(value) { if (typeof value !== 'string' || !value.trim() || value.length > 500) throw fail(400, 'Add a reason for this financial update (up to 500 characters).'); return value.trim(); }
function cleanCost(body) {
  if (!body || typeof body !== 'object') throw fail(400, 'Check the cost record.');
  const data = {};
  for (const key of ['manufacturing','packaging','shipping','additional']) data[key] = amount(body[key], 1_000_000_000);
  if (body.targetMargin !== null && (!Number.isInteger(body.targetMargin) || body.targetMargin < 0 || body.targetMargin > 9500)) throw fail(400, 'Target margin must be between 0% and 95%.');
  return { ...data, targetMargin: body.targetMargin, version: revision(body.version), reason: reason(body.reason) };
}
function cleanOrderFinancials(body, current) {
  if (!body || !Array.isArray(body.lines) || body.lines.length !== current.lines.length) throw fail(400, 'Refresh this order before editing its financial record.');
  const document = { ...current };
  document.lines = current.lines.map((line, index) => {
    if (body.lines[index]?.index !== line.index) throw fail(400, 'Order lines cannot be replaced.');
    return { ...line, ...Object.fromEntries(moneyKeys.map(key => [key, amount(body.lines[index][key], 1_000_000_000)])) };
  });
  for (const key of ['discount','shippingRevenue','shippingCost','processingFee','orderAdditional']) document[key] = amount(body[key]);
  if (document.lines.every(line => line.unitRevenue !== null)) {
    const gross = document.lines.reduce((sum,line) => sum + line.quantity * line.unitRevenue,0);
    if (document.discount !== null && document.discount > gross) throw fail(400, 'Discount cannot exceed product revenue.');
  }
  return { document, version: revision(body.version), reason: reason(body.reason) };
}
function unitEconomics(cost, sellingPrice) {
  const missing = ['manufacturing','packaging','shipping','additional'].filter(key => cost?.[key] === null || cost?.[key] === undefined);
  const totalCost = missing.length ? null : ['manufacturing','packaging','shipping','additional'].reduce((sum,key) => sum + cost[key],0);
  const profit = totalCost !== null && sellingPrice !== null ? sellingPrice - totalCost : null;
  const target = cost?.target_margin ?? null;
  return { totalCost, profit, margin: profit !== null && sellingPrice > 0 ? profit / sellingPrice * 100 : null,
    breakEven: totalCost,
    recommendedPrice: totalCost !== null && target !== null ? Number((BigInt(totalCost)*10000n + BigInt(10000-target)-1n)/BigInt(10000-target)) : null,
    maxDiscount: profit === null ? null : Math.max(0,profit),
    maxDiscountPercent: profit !== null && sellingPrice > 0 ? Math.max(0,profit)/sellingPrice*100 : null, missing };
}
function safeNumbers(value) {
  if (Array.isArray(value)) return value.map(safeNumbers);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,safeNumbers(item)]));
  if (typeof value === 'number' && (!Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER)) throw fail(503, 'Financial totals exceed the supported precision. Contact the studio.');
  return value;
}
function monthlyComparisons(data) {
  return {...data,months:data.months.map((month,index)=>{
    const previous=data.months[index-1];
    const adjacent=previous&&new Date(`${month.month}T00:00:00Z`).getUTCMonth()===(new Date(`${previous.month}T00:00:00Z`).getUTCMonth()+1)%12;
    const comparable=Boolean(adjacent&&month.closed&&previous.closed);
    const changes=Object.fromEntries(['revenue','cost','grossProfit','contributionProfit'].map(key=>[key,comparable&&month[key]!==null&&previous[key]!==null&&previous[key]!==0?(month[key]-previous[key])/Math.abs(previous[key])*100:null]));
    return {...month,changes,marginChange:comparable&&month.grossMargin!==null&&previous.grossMargin!==null?month.grossMargin-previous.grossMargin:null};
  })};
}
module.exports = { amount, cleanCost, cleanOrderFinancials, unitEconomics, safeNumbers, monthlyComparisons };
