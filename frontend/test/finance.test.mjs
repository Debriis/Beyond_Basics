import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseMoney,moneyInput,financeMoney,financeRange} from '../src/utils/finance.ts'
test('money inputs preserve paise exactly and distinguish unknown from zero',()=>{
  assert.equal(parseMoney(''),null);assert.equal(parseMoney('0'),0);assert.equal(parseMoney('0.01'),1);assert.equal(parseMoney('350.99'),35099);
  assert.equal(moneyInput(35099),'350.99');assert.equal(moneyInput(null),'');assert.match(financeMoney(null),/Not recorded/);assert.match(financeMoney(0),/₹0/);
  for(const value of ['1.005','-1','1e4','abc','Infinity','9007199254740999999'])assert.throws(()=>parseMoney(value));
});
test('financial history starts on a calendar boundary and uses India dates',()=>assert.deepEqual(financeRange(new Date('2026-12-09T19:00:00Z')),{from:'2026-07-01',to:'2026-12-10'}));
