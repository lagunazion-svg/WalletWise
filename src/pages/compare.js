import { getProduct } from '../lib/products.js';
import { getState, toggleSelected, updateState } from '../lib/store.js';
import { currency, monthlyInterest, monthlyPlanningCost, escapeHTML as e, isMoneyAmount } from '../lib/format.js';
import { Button, pageHeading, demoNote, bindActions, toast } from '../components/ui.js';
import { financialHelp } from '../components/financial-help.js';
export function mountCompare({ container, path, navigate, refreshNavigation }) {
  let amount = 500;
  function render() {
    const products = getState().selected.map(getProduct);
    if (products.length < 2) {
      const category = products[0]?.cat || getState().browse.category || 'Credit cards';
      container.innerHTML = pageHeading('Compare', 'Select two or more options from one category.') + `<div class="empty-state"><h2>${products.length ? 'One option selected' : 'No options selected'}</h2><p>${products.length ? `${e(products[0].name)} is selected.` : `Return to ${e(category.toLowerCase())} to choose options.`}</p>${Button({ label: 'Choose options', href: `#/explore?category=${encodeURIComponent(category)}` })}</div>${demoNote()}`; refreshNavigation(); return;
    }
    const category = products[0].cat, cards = category === 'Credit cards', investing = category === 'Investing';
    const scenario = path === '/compare/scenario';
    if (scenario && !cards) { navigate('/compare'); return; }
    const rows = cards ? [ ['Annual fee', p => currency(p.fee)], ['APR (yearly)', p => `${p.apr}%`], ['Security deposit', p => currency(p.deposit)], ['Requirements', p => p.req] ] : investing ? [['Yearly fund expense', p => `${p.fee}%`], ['Starting amount', p => currency(p.min)], ['Risk', p => p.risk], ['What to watch', p => p.con]] : [['Monthly fee', p => currency(p.fee)], ['Variable APY', p => `${p.apy}%`], ['Opening deposit', p => currency(p.min)], ['What to watch', p => p.con]];
    container.innerHTML = pageHeading(scenario ? 'Compare monthly costs' : 'Compare', `${category} · ${products.length} options, aligned by the same criteria.`) + financialHelp(category) + `<p class="quiet">Read across each row. ${products.length > 2 ? 'Swipe the table horizontally to see every option; the criteria stay visible.' : 'Swipe horizontally if needed to keep both options in view.'}</p>
      <div class="comparison-table-wrap" role="region" aria-label="${e(category)} comparison" tabindex="0"><table class="comparison-table" style="--columns:${products.length}"><caption class="sr-only">${e(category)} comparison</caption><thead><tr><th scope="col">Criteria</th>${products.map(p => `<th scope="col"><a href="#/product/${p.id}?from=compare">${e(p.name)}</a><button class="text-button" type="button" data-action="remove" data-value="${p.id}" aria-label="Remove ${e(p.name)} from compare">Remove</button></th>`).join('')}</tr></thead><tbody>${rows.map(([label, value]) => `<tr><th scope="row">${label}</th>${products.map(p => `<td>${e(value(p))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      ${cards ? `<p class="comparison-explainer">Lowest annual fee: ${e(products.filter(p => p.fee === Math.min(...products.map(x => x.fee))).map(p => p.name).join(', '))}. Lowest APR: ${e(products.filter(p => p.apr === Math.min(...products.map(x => x.apr))).map(p => p.name).join(', '))}. These are different trade-offs, not an approval or suitability recommendation.</p>` : ''}
      ${scenario ? `<section class="highlight"><label for="balance">Balance carried for one month ($)</label><input id="balance" type="text" inputmode="decimal" maxlength="16" value="${amount}" aria-describedby="balance-error scenario-formula"><p id="balance-error" class="field-error" role="alert"></p><div id="scenario-results"></div></section><p class="quiet" id="scenario-formula">Monthly interest estimate = balance × APR ÷ 12. The annual fee is shown separately and also divided by 12 for a monthly planning comparison. That fee allocation is not a monthly charge. Totals use unrounded estimates; displayed parts may differ by a cent due to rounding. No daily compounding, grace period or new purchases are modeled.</p>` : ''}
      <div class="button-stack">${cards && !scenario ? Button({ label: 'Compare a balance scenario', href: '#/compare/scenario' }) : ''}${investing ? Button({ label: 'Review an investment and practice buying', href: `#/product/${products[0].id}?from=compare` }) : ''}${Button({ label: 'Use shortlist in a decision plan', action: 'plan', variant: 'secondary' })}${Button({ label: scenario ? 'Back to Compare' : 'Change selection', href: scenario ? '#/compare' : `#/explore?category=${encodeURIComponent(category)}`, variant: 'secondary' })}${Button({ label: 'Clear comparison', action: 'clear', variant: 'text' })}</div>${demoNote()}`;
    if (scenario) {
      const input = container.querySelector('#balance');
      const calculate = () => {
        const valid = isMoneyAmount(input.value) && Number(input.value) <= 100000;
        input.setAttribute('aria-invalid', String(!valid));
        container.querySelector('#balance-error').textContent = valid ? '' : 'Enter $0 to $100,000 using at most two decimal places.';
        container.querySelector('#scenario-results').innerHTML = valid ? products.map(p => {
          const interest = monthlyInterest(Number(input.value), p.apr), fee = p.fee / 12;
          return `<section class="scenario-result"><h2>${e(p.name)}</h2><dl><div><dt>Estimated monthly interest</dt><dd>${currency(interest)}</dd></div><div><dt>Annual fee (billed yearly)</dt><dd>${currency(p.fee)}</dd></div><div><dt>Annual fee ÷ 12</dt><dd>${currency(fee)}</dd></div><div><dt>Combined monthly planning cost</dt><dd><strong>${currency(monthlyPlanningCost(Number(input.value), p.apr, p.fee))}</strong></dd></div></dl></section>`;
        }).join('') : '';
      }; input.addEventListener('input', () => { amount = Number(input.value); calculate(); }); calculate();
    }
    refreshNavigation();
  }
  const cleanup = bindActions(container, {
    remove: id => { toggleSelected(id); render(); refreshNavigation(); },
    clear: () => { updateState({ selected: [] }); render(); refreshNavigation(); toast('Comparison cleared.'); },
    plan: () => { updateState({ draft: { ...(getState().draft || {}), shortlist: [...getState().selected] } }); navigate('/plan'); }
  }); render(); return cleanup;
}
