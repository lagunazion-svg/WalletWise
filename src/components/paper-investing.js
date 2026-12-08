import { toast, confirmAction, Button } from './ui.js';
import { getState, buyInvestment, previewInvestmentPurchase, undoLastPurchase, sellHolding, updateState } from '../lib/store.js';
import { getProduct } from '../lib/products.js';
import { investmentPrice } from '../lib/investment-prices.js';
import { currency, escapeHTML as e } from '../lib/format.js';
const unitsText = value => Number(value.toFixed(6)).toLocaleString('en-US', { maximumFractionDigits: 6 });
export function paperBalance() {
  const state = getState();
  const holdings = Object.entries(state.holdings);
  const value = holdings.reduce((sum, [id, units]) => sum + units * investmentPrice(id), 0);
  return `<section class="highlight practice-portfolio"><h2>Practice investing</h2><p>Learn with a separate ${currency(5000)} starting balance of fictional money. This is not your emergency savings.</p><div class="portfolio-totals"><p>Practice cash<strong>${currency(state.paperCash / 100)}</strong></p><p>Investments<strong>${currency(value)}</strong></p></div>
    ${holdings.length ? `<ul class="holding-list">${holdings.map(([id, units]) => `<li><div><strong>${e(getProduct(id).name)}</strong><p>${currency(units * investmentPrice(id))} · ${unitsText(units)} units · ${((units * investmentPrice(id) / (value || 1)) * 100).toFixed(1)}% of holdings</p><meter min="0" max="${value}" value="${units * investmentPrice(id)}" aria-label="${e(getProduct(id).name)} allocation"></meter></div><button type="button" class="text-button" data-sell-holding="${id}">Sell holding</button></li>`).join('')}</ul>` : '<p class="quiet">No investments yet. Compare options, then open details to practice buying.</p>'}
    ${state.lastPurchase ? '<button type="button" class="button button-secondary" data-undo-purchase>Undo last purchase</button>' : ''}
    ${state.tradeHistory.length ? `<details><summary>Practice transaction history</summary><ul class="transaction-list">${state.tradeHistory.slice(-10).reverse().map(item => `<li>${e(item.type === 'buy' ? 'Bought' : item.type === 'sell' ? 'Sold' : 'Purchase undone')}: ${e(getProduct(item.productId).name)} · ${currency(item.cost / 100)}</li>`).join('')}</ul></details>` : ''}
    <details class="practice-settings"><summary>Practice settings</summary><button type="button" class="text-button destructive" data-reset-paper>Reset practice investments…</button><p class="quiet">Reset asks for confirmation and clears practice holdings only.</p></details></section>`;
}
export function paperPurchase(product) {
  const price = investmentPrice(product.id);
  if (!price) return '';
  const state = getState();
  const draft = state.purchaseDrafts[product.id] || { mode: 'dollars', amount: '' };
  return `<form class="paper-purchase" data-buy-product="${product.id}" novalidate>
    <h2>Practice purchase</h2><p class="quiet">A unit is a small ownership portion. You can buy part of a unit with fictional money.</p><p>Sample price: <strong>${currency(price)} per unit</strong></p>
    <div class="field"><label for="buy-mode-${product.id}">Enter amount in</label><select id="buy-mode-${product.id}" name="mode"><option value="dollars" ${draft.mode === 'dollars' ? 'selected' : ''}>Dollars</option><option value="units" ${draft.mode === 'units' ? 'selected' : ''}>Units</option></select></div>
    <div class="field"><label for="buy-amount-${product.id}" data-amount-label>${draft.mode === 'units' ? 'Number of units' : 'Amount ($)'}</label><input id="buy-amount-${product.id}" name="amount" type="text" inputmode="decimal" maxlength="30" value="${e(draft.amount)}" aria-describedby="cash-${product.id} purchase-preview-${product.id}" required><p class="field-hint" id="cash-${product.id}">Available practice cash: ${currency(state.paperCash / 100)}</p></div>
    <button class="text-button" type="button" data-use-max="${product.id}" ${state.paperCash < 1 ? 'disabled' : ''}>Use max</button>
    <p id="purchase-preview-${product.id}" class="purchase-preview" aria-live="polite">Enter an amount to preview its cost.</p><p class="field-error" role="alert" data-buy-error></p>
    <button class="button button-primary" type="submit">Review practice purchase</button><p class="quiet">You will confirm the product, cost, units and remaining cash before buying. No real money moves.</p></form>`;
}
export function bindPaperPurchases(container, refresh) {
  let busy = false;
  const saveAndPreview = form => {
    const id = form.dataset.buyProduct;
    const mode = form.elements.mode.value;
    const amount = form.elements.amount.value;
    updateState({ purchaseDrafts: { ...getState().purchaseDrafts, [id]: { mode, amount } } });
    form.querySelector('[data-amount-label]').textContent = mode === 'units' ? 'Number of units' : 'Amount ($)';
    const quote = previewInvestmentPurchase(id, mode, amount);
    form.querySelector('.purchase-preview').textContent = quote.error ? (amount ? quote.error : 'Enter an amount to preview its cost.') : `${unitsText(quote.units)} units = ${currency(quote.cost / 100)}. Cash after purchase: ${currency(quote.remaining / 100)}.`;
    form.querySelector('[data-buy-error]').textContent = '';
  };
  const onInput = event => { const form = event.target.closest('[data-buy-product]'); if (form) saveAndPreview(form); };
  const onClick = async event => {
    if (busy) return;
    const max = event.target.closest('[data-use-max]');
    if (max) {
      const form = max.closest('form');
      form.elements.mode.value = 'dollars'; form.elements.amount.value = (getState().paperCash / 100).toFixed(2); saveAndPreview(form); form.elements.amount.focus(); return;
    }
    const sell = event.target.closest('[data-sell-holding]');
    const reset = event.target.closest('[data-reset-paper]');
    const undo = event.target.closest('[data-undo-purchase]');
    if (!sell && !reset && !undo) return;
    busy = true;
    try {
      if (reset) {
        if (!await confirmAction('Reset practice investments?', 'This removes all practice holdings and transaction history, restores $5,000 of fictional cash, and clears entered purchase amounts. Bank balances and bill payments will stay unchanged.', 'Reset practice investments')) return;
        updateState({ paperCash: 500000, holdings: {}, lastPurchase: null, tradeHistory: [], purchaseDrafts: {} }); toast('Practice investments reset.');
      } else if (sell) {
        const id = sell.dataset.sellHolding;
        const units = getState().holdings[id];
        if (!units) return;
        if (!await confirmAction('Sell this practice holding?', `${getProduct(id).name}\nSell ${unitsText(units)} units at the fixed sample price for ${currency(units * investmentPrice(id))}.\nOnly this holding is affected. No real money moves.`, 'Sell practice holding')) return;
        const result = sellHolding(id); toast(result.error || 'Holding sold. Practice cash restored.');
      } else { const result = undoLastPurchase(); toast(result.error || 'Last purchase undone. Other holdings are unchanged.'); }
      refresh();
    } finally { busy = false; }
  };
  const onSubmit = async event => {
    const form = event.target.closest('[data-buy-product]'); if (!form) return;
    event.preventDefault(); if (busy) return;
    const id = form.dataset.buyProduct, mode = form.elements.mode.value, amount = form.elements.amount.value;
    const quote = previewInvestmentPurchase(id, mode, amount);
    if (quote.error) { form.querySelector('[data-buy-error]').textContent = quote.error; form.elements.amount.setAttribute('aria-invalid', 'true'); form.elements.amount.focus(); return; }
    form.elements.amount.removeAttribute('aria-invalid'); busy = true;
    try {
      const confirmed = await confirmAction('Review practice purchase', `${getProduct(id).name}\nCost: ${currency(quote.cost / 100)}\nUnits: ${unitsText(quote.units)} at ${currency(quote.price)} each\nPractice cash after purchase: ${currency(quote.remaining / 100)}\nNo transaction fee is modeled. Ongoing product expenses are listed separately.${quote.remaining === 0 ? '\nThis uses all of your available practice cash.' : ''}\nThis is a simulation; no real money will move.`, 'Confirm practice purchase');
      if (!confirmed) return;
      if (getState().paperCash !== quote.available) { toast('Practice cash changed. Review this purchase again.'); return; }
      const result = buyInvestment(id, mode, amount);
      if (result.error) { form.querySelector('[data-buy-error]').textContent = result.error; return; }
      updateState({ purchaseDrafts: { ...getState().purchaseDrafts, [id]: { mode: 'dollars', amount: '' } } });
      refresh(); toast(`Practice purchase complete: ${currency(result.cost / 100)}. Undo is available in your practice portfolio.`);
    } finally { busy = false; }
  };
  container.addEventListener('input', onInput); container.addEventListener('change', onInput); container.addEventListener('submit', onSubmit); container.addEventListener('click', onClick);
  return () => { container.removeEventListener('input', onInput); container.removeEventListener('change', onInput); container.removeEventListener('submit', onSubmit); container.removeEventListener('click', onClick); };
}
