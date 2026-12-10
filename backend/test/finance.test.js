const {test}=require('node:test');
const assert=require('node:assert/strict');
const {cleanCost,cleanOrderFinancials,unitEconomics,safeNumbers,monthlyComparisons}=require('../src/services/finance');
test('cost validation preserves unknowns and explicit zero; rejects fractional paise, coercion and impossible margins',()=>{
  const base={manufacturing:10000,packaging:0,shipping:null,additional:0,targetMargin:3000,version:-1,reason:'Supplier invoice'};
  assert.equal(cleanCost(base).shipping,null);assert.equal(cleanCost(base).packaging,0);
  for(const patch of [{shipping:undefined},{manufacturing:'100'},{packaging:-1},{additional:0.5},{targetMargin:9600},{reason:''},{version:0.5}])assert.throws(()=>cleanCost({...base,...patch}),{status:400});
});
test('month comparisons reject partial periods, unknown profits and zero baselines, while loss recovery has the correct sign',()=>{
  const data={months:[{month:'2026-10-01',closed:true,revenue:100,cost:200,grossProfit:-100,contributionProfit:-100,grossMargin:-100},{month:'2026-11-01',closed:true,revenue:200,cost:100,grossProfit:100,contributionProfit:100,grossMargin:50},{month:'2026-12-01',closed:false,revenue:200,cost:null,grossProfit:null,contributionProfit:null,grossMargin:null}]};
  const result=monthlyComparisons(data);assert.equal(result.months[1].changes.revenue,100);assert.equal(result.months[1].changes.contributionProfit,200);assert.equal(result.months[1].marginChange,150);assert.equal(result.months[2].changes.revenue,null);
});
test('unit economics uses margin rather than markup and rounds recommended price upward to the next paise',()=>{
  const c={manufacturing:10000,packaging:1000,shipping:5000,additional:100,target_margin:3000};
  const result=unitEconomics(c,35000);assert.equal(result.totalCost,16100);assert.equal(result.profit,18900);assert.equal(result.margin,54);assert.equal(result.recommendedPrice,23000);assert.equal(result.maxDiscount,18900);
  assert.equal(unitEconomics({...c,additional:101},35000).recommendedPrice,23002);
  assert.equal(unitEconomics({...c,manufacturing:null},35000).profit,null);assert.equal(unitEconomics(c,null).profit,null);
  assert.equal(unitEconomics(c,10000).maxDiscount,0);assert.equal(unitEconomics(c,0).margin,null);
});
test('order financial edits preserve identities and historical quantities, reject excess discounts and require a reason',()=>{
  const current={lines:[{index:0,productId:'card',quantity:2,unitRevenue:35000,manufacturing:null,packaging:null,additional:null}],discount:0,shippingRevenue:12000,shippingCost:null,processingFee:null,orderAdditional:null};
  const body={...structuredClone(current),version:0,reason:'Confirmed invoice'};body.lines[0].quantity=999;
  assert.equal(cleanOrderFinancials(body,current).document.lines[0].quantity,2);
  assert.throws(()=>cleanOrderFinancials({...body,discount:70001},current),{status:400});
  assert.throws(()=>cleanOrderFinancials({...body,lines:[]},current),{status:400});
  assert.throws(()=>safeNumbers({total:Number.MAX_SAFE_INTEGER+1}),{status:503});
});
