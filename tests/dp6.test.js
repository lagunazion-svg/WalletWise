import test from 'node:test';
import assert from 'node:assert/strict';
import { quotePurchase } from '../src/lib/practice-trading.js';
import { clearAll, getState, updateState, toggleSelected, buyInvestment, undoLastPurchase, sellHolding, normalizeState } from '../src/lib/store.js';
import { paySelectedExpenses, payAllExpenses, moneySnapshot, undoBill, billStatus } from '../src/lib/money-demo.js';
import { createDraft, validateStep } from '../src/lib/plan-model.js';
import { monthlyPlanningCost } from '../src/lib/format.js';
test('monthly comparison includes annual fee and rounds the combined unrounded estimate', () => {
  assert.equal(monthlyPlanningCost(500,22.9,25),11.63);
  assert.equal(monthlyPlanningCost(500,24.9,0),10.38);
  assert.equal(monthlyPlanningCost(0,22.9,25),2.08);
  assert.throws(()=>monthlyPlanningCost(500,22.9,-25),RangeError);
});
test('all five investments can be selected and restored across a session', () => {
  clearAll(); for (let i=1;i<=5;i++) assert.ok(toggleSelected('i'+i).added);
  assert.equal(getState().selected.length,5); assert.equal(normalizeState(getState()).selected.length,5);
});
test('purchase preview does not spend cash; invalid precision and excessive spending explain recovery', () => {
  clearAll(); const quote=quotePurchase('i1','dollars','5000',getState().paperCash);
  assert.equal(quote.remaining,0); assert.equal(getState().paperCash,500000);
  assert.match(quotePurchase('i1','dollars','1.234',500000).error,/decimal/);
  assert.match(quotePurchase('i1','dollars','1e3',500000).error,/decimal/);
  assert.match(quotePurchase('i1','dollars','6000',500000).error,/5,000.00/);
  assert.match(quotePurchase('i1','units','0.0000001',500000).error,/six/);
});
test('buy and undo restore only the last practice purchase', () => {
  clearAll(); buyInvestment('i2','dollars','100'); const other=getState().holdings.i2;
  buyInvestment('i1','dollars','4900'); assert.equal(getState().paperCash,0);
  const result=undoLastPurchase(); assert.equal(result.cost,490000); assert.equal(getState().paperCash,490000);
  assert.equal(getState().holdings.i2,other); assert.equal(getState().holdings.i1,undefined);
  assert.ok(undoLastPurchase().error);
});
test('selling one holding restores cash without clearing another holding or bills', () => {
  clearAll(); buyInvestment('i1','dollars','1000'); buyInvestment('i2','dollars','500'); updateState({payments:{rent:'checking'}});
  const before=getState().holdings.i2; sellHolding('i1');
  assert.equal(getState().paperCash,450000); assert.equal(getState().holdings.i2,before); assert.equal(getState().payments.rent,'checking');
});
test('selected bills deduct only their amounts and reject insufficient accounts', () => {
  const result=paySelectedExpenses({},'spending',['power']); assert.equal(result.total,12500);
  assert.equal(moneySnapshot(result.payments).accounts.find(a=>a.id==='spending').balance,5500);
  assert.equal(moneySnapshot(result.payments).unpaid.length,5);
  assert.ok(paySelectedExpenses({},'spending',['rent']).error);
  assert.ok(paySelectedExpenses({},'checking',[]).error);
  assert.ok(paySelectedExpenses({rent:'checking'},'checking',['rent']).error);
});
test('individual undo preserves other paid bills and restores the correct funding account', () => {
  const first=paySelectedExpenses({},'checking',['rent']); const second=paySelectedExpenses(first.payments,'savings',['power']);
  const undone=undoBill(second.payments,'rent'); assert.deepEqual(undone.payments,{power:'savings'});
  const accounts=moneySnapshot(undone.payments).accounts;
  assert.equal(accounts.find(a=>a.id==='checking').balance,320000); assert.equal(accounts.find(a=>a.id==='savings').balance,487500);
});
test('pay all remains available and agrees with selected-bill totals', () => {
  const all=payAllExpenses({},'checking'); assert.equal(all.total,212500); assert.equal(all.count,6);
});
test('bill urgency handles overdue, today and future dates in Central Time', () => {
  const bill={due:'Nov 18'};
  assert.equal(billStatus(bill,new Date('2026-11-19T18:00:00Z')).label,'Overdue · 1 day late');
  assert.equal(billStatus(bill,new Date('2026-11-18T18:00:00Z')).label,'Due today');
  assert.equal(billStatus(bill,new Date('2026-11-16T18:00:00Z')).label,'Due in 2 days');
  assert.equal(billStatus(bill,new Date('2026-12-07T18:00:00Z')).days,-19);
});
test('plan amounts reject precision beyond cents and reasoning requires more than a stray key', () => {
  const draft=createDraft({available:'150.001',buffer:'500',reason:'w',next:'Verify fees',understand:true});
  assert.ok(validateStep(2,draft)); draft.available='150.00'; assert.equal(validateStep(2,draft),null);
  assert.ok(validateStep(8,draft)); draft.reason='Keep monthly fees low.'; assert.equal(validateStep(8,draft),null);
});
test('purchase drafts survive normalization for returning from product details', () => {
  const state=normalizeState({purchaseDrafts:{i1:{mode:'units',amount:'12.25'}},paperCash:500000});
  assert.deepEqual(state.purchaseDrafts.i1,{mode:'units',amount:'12.25'});
});
