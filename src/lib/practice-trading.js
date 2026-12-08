import { investmentPrice } from './investment-prices.js';
import { currency } from './format.js';
export function quotePurchase(id, mode, rawAmount, cashCents) {
  const price = investmentPrice(id);
  if (!price || !['dollars', 'units'].includes(mode)) return { error: 'Choose an investment and purchase type.' };
  const text = String(rawAmount).trim();
  const valid = mode === 'dollars' ? /^\d+(\.\d{1,2})?$/.test(text) : /^\d+(\.\d{1,6})?$/.test(text);
  if (!valid) return { error: mode === 'dollars' ? 'Enter a dollar amount with at most two decimal places, such as 25.50.' : 'Enter units with at most six decimal places.' };
  const amount = Number(text);
  if (!Number.isFinite(amount) || amount <= 0) return { error: 'Enter an amount greater than zero.' };
  const cost = Math.round((mode === 'dollars' ? amount : amount * price) * 100);
  if (cost < 1) return { error: 'The minimum practice purchase is $0.01.' };
  if (cost > cashCents) return { error: `You have ${currency(cashCents / 100)} in practice cash. Reduce the amount or choose Use max.` };
  const units = mode === 'units' ? amount : cost / 100 / price;
  return { id, price, cost, units, available: cashCents, remaining: cashCents - cost };
}
