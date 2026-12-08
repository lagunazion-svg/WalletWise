import { categories, getProducts, getProduct } from './products.js';
import { normalizePayments } from './money-demo.js';
import { investmentPrice } from './investment-prices.js';
import { quotePurchase } from './practice-trading.js';
export const STORAGE_KEY = 'wallet-wise-frontend-v1';
const emptyState = () => ({ selected: [], saved: [], plan: null, draft: null, draftStep: 0, payments: {}, paperCash: 500000, holdings: {}, purchaseDrafts: {}, lastPurchase: null, tradeHistory: [], paymentHistory: [], browse: {}, budget: null });
let state = emptyState();
let storageAvailable = true;
export function normalizeState(value) {
  const result = emptyState();
  if (!value || typeof value !== 'object') return result;
  result.payments = normalizePayments(value.payments);
  if (Number.isInteger(value.paperCash) && value.paperCash >= 0 && value.paperCash <= 500000) result.paperCash = value.paperCash;
  for (const id of ['i1', 'i2', 'i3', 'i4', 'i5']) {
    const units = value.holdings?.[id];
    if (Number.isFinite(units) && units > 0) result.holdings[id] = units;
  }
  result.browse = value.browse && typeof value.browse === 'object' ? { category: categories.includes(value.browse.category) ? value.browse.category : 'Credit cards', query: String(value.browse.query || '').slice(0, 180), noFee: value.browse.noFee === true, sort: ['fee','apr','original'].includes(value.browse.sort) ? value.browse.sort : 'original' } : {};
  for (const product of getProducts('Investing')) {
    const draft = value.purchaseDrafts?.[product.id];
    if (draft && typeof draft === 'object') result.purchaseDrafts[product.id] = { mode: draft.mode === 'units' ? 'units' : 'dollars', amount: String(draft.amount ?? '').slice(0, 30) };
  }
  const last = value.lastPurchase;
  if (last && investmentPrice(last.id) && Number.isFinite(last.units) && last.units > 0 && Number.isInteger(last.cost) && last.cost > 0) result.lastPurchase = { id: last.id, units: last.units, cost: last.cost };
  result.tradeHistory = Array.isArray(value.tradeHistory) ? value.tradeHistory.filter(x => x && investmentPrice(x.productId) && ['buy','sell','undo'].includes(x.type) && Number.isInteger(x.cost) && x.cost > 0).slice(-50).map(x => ({ productId: x.productId, type: x.type, cost: x.cost, at: String(x.at || '') })) : [];
  result.paymentHistory = Array.isArray(value.paymentHistory) ? value.paymentHistory.filter(x => x && Array.isArray(x.billIds) && typeof x.accountId === 'string' && Number.isInteger(x.total)).slice(-50).map(x => ({ billIds: x.billIds.filter(id => typeof id === 'string'), accountId: x.accountId, total: x.total, at: String(x.at || '') })) : [];
  if (value.budget && ['income','everyday','savings'].every(key => Number.isInteger(value.budget[key]) && value.budget[key] >= 0 && value.budget[key] <= 100000000)) result.budget = { income: value.budget.income, everyday: value.budget.everyday, savings: value.budget.savings };
  for (const key of ['selected', 'saved']) result[key] = [...new Set((Array.isArray(value[key]) ? value[key] : []).filter(id => typeof id === 'string' && getProduct(id)))];
  result.selected = result.selected.filter(id => getProduct(id).cat === getProduct(result.selected[0])?.cat).slice(0, getProducts(getProduct(result.selected[0])?.cat).length);
  for (const key of ['plan', 'draft']) if (value[key] && typeof value[key] === 'object' && !Array.isArray(value[key])) result[key] = { ...value[key] };
  result.draftStep = Number.isInteger(value.draftStep) ? Math.min(9, Math.max(0, value.draftStep)) : 0;
  return result;
}
try {
  state = normalizeState(JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY) ?? 'null'));

}
catch { storageAvailable = false; }
export function getState() { return structuredClone(state); }
export function canPersist() { return storageAvailable; }
export function updateState(patch) {
  state = normalizeState({ ...state, ...patch });
  try { globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(state)); }
  catch { storageAvailable = false; }
  return getState();
}
export function toggleSaved(id) {
  if (!getProduct(id)) return;
  return updateState({ saved: state.saved.includes(id) ? state.saved.filter(item => item !== id) : [...state.saved, id] });
}
export function toggleSelected(id) {
  const product = getProduct(id);
  if (!product) return { error: 'That option is unavailable.' };
  if (state.selected.includes(id)) { updateState({ selected: state.selected.filter(item => item !== id) }); return { removed: true }; }
  if (state.selected.length && getProduct(state.selected[0]).cat !== product.cat) return { error: 'Compare options in the same category.', clearRequired: true };
  if (state.selected.length >= getProducts(product.cat).length) return { error: 'Every option in this category is already selected.' };
  updateState({ selected: [...state.selected, id] });
  return { added: true };
}
export function clearAll() { state = emptyState(); updateState(state); }

export function previewInvestmentPurchase(id, mode, amount) { return quotePurchase(id, mode, amount, state.paperCash); }
export function buyInvestment(id, mode, amount) {
  const quote = previewInvestmentPurchase(id, mode, amount);
  if (quote.error) return quote;
  updateState({ paperCash: quote.remaining, holdings: { ...state.holdings, [id]: (state.holdings[id] || 0) + quote.units }, lastPurchase: { id, units: quote.units, cost: quote.cost }, tradeHistory: [...state.tradeHistory, { productId: id, type: 'buy', cost: quote.cost, at: new Date().toISOString() }] });
  return quote;
}
export function undoLastPurchase() {
  const last = state.lastPurchase;
  if (!last || (state.holdings[last.id] || 0) + 1e-9 < last.units) return { error: 'No purchase is available to undo.' };
  const holdings = { ...state.holdings };
  holdings[last.id] -= last.units;
  if (holdings[last.id] < 1e-9) delete holdings[last.id];
  updateState({ paperCash: state.paperCash + last.cost, holdings, lastPurchase: null, tradeHistory: [...state.tradeHistory, { productId: last.id, type: 'undo', cost: last.cost, at: new Date().toISOString() }] });
  return { cost: last.cost };
}
export function sellHolding(id) {
  const units = state.holdings[id];
  if (!units || !investmentPrice(id)) return { error: 'There is no holding to sell.' };
  const cost = Math.round(units * investmentPrice(id) * 100);
  const holdings = { ...state.holdings }; delete holdings[id];
  updateState({ paperCash: state.paperCash + cost, holdings, lastPurchase: null, tradeHistory: [...state.tradeHistory, { productId: id, type: 'sell', cost, at: new Date().toISOString() }] });
  return { cost };
}
