import { getState, updateState } from '../lib/store.js';
import { demoExpenses, demoBudget, totalBills, moneySnapshot, paySelectedExpenses, undoBill, billStatus } from '../lib/money-demo.js';
import { currency, escapeHTML as e, isMoneyAmount } from '../lib/format.js';
import { Button, pageHeading, bindActions, confirmAction, toast } from '../components/ui.js';
import { paperBalance, bindPaperPurchases } from '../components/paper-investing.js';
const cash = cents => currency(cents / 100);
export function mountMoney({ container }) {
  let accountId = 'checking', busy = false, receipt = '', editingBudget = false;
  let selected = new Set(moneySnapshot(getState().payments).unpaid.map(bill => bill.id));
  function render() {
    const state = getState();
    const { accounts, unpaid, paid } = moneySnapshot(state.payments);
    selected = new Set([...selected].filter(id => unpaid.some(bill => bill.id === id)));
    const bills = unpaid.filter(bill => selected.has(bill.id));
    const total = bills.reduce((sum, bill) => sum + bill.amount, 0);
    const outstanding = unpaid.reduce((sum, bill) => sum + bill.amount, 0);
    const account = accounts.find(item => item.id === accountId);
    const insufficient = total > account.balance;
    const budget = state.budget || demoBudget;
    const remaining = budget.income - totalBills - budget.everyday - budget.savings;
    const accountTotal = accounts.reduce((sum, item) => sum + item.balance, 0);
    const sorted = [...demoExpenses].sort((a, b) => Number(Boolean(paid[a.id])) - Number(Boolean(paid[b.id])) || billStatus(a).days - billStatus(b).days);
    container.innerHTML = pageHeading('Money', 'Sample accounts and bills for November 2026. No real money moves.') + `
      ${receipt ? `<p class="money-success" role="status">${e(receipt)}</p>` : ''}
      <section class="highlight money-overview"><p>Current bank balances</p><p class="large-metric">${cash(accountTotal)}</p><p>${cash(outstanding)} still needs to be paid. Bank money after all unpaid bills: <strong>${cash(accountTotal - outstanding)}</strong>.</p><p class="quiet">Unpaid bills have not yet been deducted. Practice investing is a separate balance.</p><a class="button button-secondary" href="#payment-section">Review and pay bills</a></section>
      <section class="money-section" aria-labelledby="accounts-title"><h2 id="accounts-title">Your bank accounts</h2><div class="card-stack">${accounts.map(item => `<article class="card money-account"><div><h3>${e(item.name)}</h3><p class="quiet">Sample bank · •••• ${item.last4}</p></div><strong>${cash(item.balance)}</strong></article>`).join('')}</div></section>
      <section class="money-section card" aria-labelledby="budget-title"><h2 id="budget-title">Your monthly budget</h2><p>These example amounts reserve money for bills, everyday spending and savings. You can adjust the budget below.</p><dl class="money-breakdown">${[['Monthly income', budget.income], ['All bills this month', totalBills], ['Everyday spending', budget.everyday], ['Savings goal', budget.savings], ['Money left over', remaining]].map(([label, amount]) => `<div><dt>${label}</dt><dd>${cash(amount)}</dd></div>`).join('')}</dl><p class="quiet">Paid bills stay in the monthly budget so they are not counted twice. Your savings goal is not moved automatically.</p>${Button({ label: editingBudget ? 'Cancel budget changes' : 'Edit monthly budget', action: 'edit-budget', variant: 'secondary' })}${editingBudget ? `<form id="budget-form" novalidate>${[['income','Monthly income ($)'],['everyday','Everyday spending ($)'],['savings','Savings goal ($)']].map(([key,label]) => `<div class="field"><label for="budget-${key}">${label}</label><input id="budget-${key}" name="${key}" type="text" inputmode="decimal" value="${(budget[key] / 100).toFixed(2)}"></div>`).join('')}<p class="field-error" role="alert" id="budget-error"></p><button type="submit" class="button button-primary">Save budget changes</button></form>` : ''}</section>
      <section id="payment-section" class="money-section" aria-labelledby="expenses-title"><h2 id="expenses-title">Select bills to pay</h2><p class="quiet">Due dates below are in November 2026; urgency is calculated using today’s date in Central Time.</p><div class="inline-actions">${Button({ label: 'Select all unpaid', action: 'select-all', variant: 'secondary', disabled: !unpaid.length })}${Button({ label: 'Clear selection', action: 'select-none', variant: 'secondary', disabled: !selected.size })}</div><div class="card-stack">${sorted.map(bill => {
      const status = billStatus(bill);
      return `<article class="card money-expense ${!paid[bill.id] ? status.kind : ''}"><div class="bill-copy">${!paid[bill.id] ? `<label class="bill-checkbox"><input type="checkbox" data-bill="${bill.id}" ${selected.has(bill.id) ? 'checked' : ''}><span><strong>${e(bill.name)}</strong><span class="quiet">${e(bill.category)} · Due ${bill.due}, 2026</span><span class="bill-status ${status.kind}">${e(status.label)}</span></span></label>` : `<h3>${e(bill.name)}</h3><p class="money-paid">Paid from ${e(accounts.find(item => item.id === paid[bill.id]).name)}</p>${Button({ label: `Undo ${bill.name} payment`, action: 'undo-bill', value: bill.id, variant: 'text' })}`}</div><strong>${cash(bill.amount)}</strong></article>`;
    }).join('')}</div></section>
      <section class="money-section card" aria-labelledby="pay-title"><h2 id="pay-title">${unpaid.length ? 'Review selected payments' : 'All sample bills are paid'}</h2>${unpaid.length ? `<div class="field"><label for="funding-account">Pay selected bills from</label><select id="funding-account">${accounts.map(item => `<option value="${item.id}" ${item.id === accountId ? 'selected' : ''} ${item.balance < total ? 'disabled' : ''}>${e(item.name)} · ${cash(item.balance)}${item.balance < total ? ' · Not enough for this selection' : ''}</option>`).join('')}</select></div><p>${selected.size} selected bills · <strong>${cash(total)}</strong> total</p><p>Account balance after payment: ${insufficient ? 'Choose another account or fewer bills' : cash(account.balance - total)}</p>${accountId === 'savings' ? '<p class="notice">This uses emergency savings. Consider using checking first to keep emergency money accessible.</p>' : ''}${insufficient ? '<p class="field-error" role="status">This account cannot cover the selected bills. Choose another account or fewer bills.</p>' : ''}${Button({ label: `Review ${selected.size} payment${selected.size === 1 ? '' : 's'} · ${cash(total)}`, action: 'pay', disabled: insufficient || busy || !selected.size })}<p class="quiet">You will review each bill and the resulting balance before confirming.</p>` : '<p>You can undo any paid bill individually above.</p>'}</section>
      ${state.paymentHistory.length ? `<details class="money-section learning"><summary>Payment history</summary><ul class="transaction-list">${state.paymentHistory.slice(-10).reverse().map(item => `<li>${e(item.billIds.map(id => demoExpenses.find(bill => bill.id === id)?.name).filter(Boolean).join(', '))}: ${cash(item.total)} from ${e(accounts.find(account => account.id === item.accountId)?.name || item.accountId)}. ${item.billIds.some(id => !paid[id]) ? 'One or more payments have since been undone.' : 'Recorded in this simulation.'}</li>`).join('')}</ul></details>` : ''}
      <section class="money-section">${paperBalance()}<a class="button button-secondary" href="#/explore?category=Investing">Compare practice investments</a></section>
      <details class="practice-settings money-section"><summary>Sample account settings</summary><p class="quiet">These three fictional bank accounts are fixed for the classroom demonstration; you cannot connect real accounts.</p>${Button({ label: 'Reset sample bill payments…', action: 'reset-money', variant: 'text' })}</details>`;
    const jump = container.querySelector('a[href="#payment-section"]');
    jump.addEventListener('click', event => { event.preventDefault(); container.querySelector('#payment-section').scrollIntoView({ block: 'start' }); });
    container.querySelector('#budget-form')?.addEventListener('submit', event => {
      event.preventDefault(); const values = Object.fromEntries(new FormData(event.target));
      let error = !Object.values(values).every(value => isMoneyAmount(value) && Number(value) <= 1000000) ? 'Enter non-negative dollar amounts with at most two decimal places.' : '';
      const result = Object.fromEntries(Object.entries(values).map(([key,value]) => [key,Math.round(Number(value)*100)]));
      if (!error && result.income < totalBills + result.everyday + result.savings) error = 'Income must cover listed bills, everyday spending and the savings goal. Reduce an allocation or increase example income.';
      if (error) { container.querySelector('#budget-error').textContent = error; return; }
      updateState({ budget: result }); editingBudget = false; render(); toast('Monthly budget saved.');
    });
  }
  const onChange = event => {
    if (event.target.id === 'funding-account') { accountId = event.target.value; render(); container.querySelector('#funding-account')?.focus(); }
    if (event.target.matches('[data-bill]')) { const id = event.target.dataset.bill; event.target.checked ? selected.add(id) : selected.delete(id); render(); container.querySelector(`[data-bill="${id}"]`)?.focus(); }
  };
  container.addEventListener('change', onChange);
  const cleanup = bindActions(container, {
    'select-all': () => { selected = new Set(moneySnapshot(getState().payments).unpaid.map(bill => bill.id)); render(); },
    'select-none': () => { selected.clear(); render(); },
    'edit-budget': () => { editingBudget = !editingBudget; render(); },
    'undo-bill': id => { const result = undoBill(getState().payments, id); if (result.error) toast(result.error); else { updateState({ payments: result.payments }); selected.add(id); receipt = `${demoExpenses.find(bill => bill.id === id).name} payment undone. Its original account balance is restored.`; render(); } },
    pay: async () => {
      if (busy) return;
      const ids = [...selected], result = paySelectedExpenses(getState().payments, accountId, ids);
      if (result.error) { toast(result.error); return; }
      busy = true;
      try {
        const account = moneySnapshot(getState().payments).accounts.find(item => item.id === accountId);
        const confirmed = await confirmAction('Review simulated bill payments', `${result.bills.map(bill => `${bill.name}: ${cash(bill.amount)}`).join('\n')}\nTotal: ${cash(result.total)}\nFrom: ${account.name}\nBalance before: ${cash(account.balance)}\nBalance after: ${cash(account.balance - result.total)}${account.id === 'savings' ? '\nWarning: this uses emergency savings.' : ''}\nNo real money will move.`, 'Confirm simulated payments');
        if (confirmed) {
          const latest = paySelectedExpenses(getState().payments, accountId, ids);
          if (latest.error) toast(latest.error);
          else { updateState({ payments: latest.payments, paymentHistory: [...getState().paymentHistory, { billIds: ids, accountId, total: latest.total, at: new Date().toISOString() }] }); receipt = `${latest.count} bill${latest.count === 1 ? '' : 's'} paid in this simulation: ${cash(latest.total)} from ${account.name}. Undo is available on each bill.`; }
        }
      } finally { busy = false; render(); }
    },
    'reset-money': async () => {
      if (!await confirmAction('Reset sample bill payments?', 'Restore the original sample bank balances and mark all bills unpaid. Practice investments and your decision plan stay unchanged.', 'Reset bill payments')) return;
      updateState({ payments: {}, paymentHistory: [] }); selected = new Set(demoExpenses.map(bill => bill.id)); receipt = ''; accountId = 'checking'; render(); toast('Sample bank balances restored.');
    }
  });
  const cleanupPractice = bindPaperPurchases(container, render);
  render(); return () => { cleanup(); cleanupPractice(); container.removeEventListener('change', onChange); };
}
