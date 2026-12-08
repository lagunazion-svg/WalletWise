// zion - hardcoded demo data for the money demo
export const demoAccounts = [
  { id: 'checking', name: 'Everyday Checking', last4: '4821', balance: 320000 },
  { id: 'savings', name: 'Emergency Savings', last4: '9036', balance: 500000 },
  { id: 'spending', name: 'Spending Account', last4: '1174', balance: 18000 }
];
export const demoExpenses = [
  { id: 'rent', name: 'Rent', category: 'Housing', due: 'Nov 18', amount: 140000 },
  { id: 'power', name: 'Electric bill', category: 'Utilities', due: 'Nov 20', amount: 12500 },
  { id: 'internet', name: 'Internet', category: 'Utilities', due: 'Nov 21', amount: 6500 },
  { id: 'phone', name: 'Phone plan', category: 'Utilities', due: 'Nov 23', amount: 5500 },
  { id: 'insurance', name: 'Car insurance', category: 'Transport', due: 'Nov 25', amount: 16000 },
  { id: 'card', name: 'Credit card statement', category: 'Debt payment', due: 'Nov 27', amount: 32000 }
];
export const demoBudget = { income: 420000, everyday: 75000, savings: 60000 };
export const totalBills = demoExpenses.reduce((sum, bill) => sum + bill.amount, 0);
export function normalizePayments(value) {
  const result = {};
  if (!value || typeof value !== 'object') return result;
  for (const bill of demoExpenses) {
    if (demoAccounts.some(account => account.id === value[bill.id])) result[bill.id] = value[bill.id];
  }
  return result;
}
export function moneySnapshot(payments = {}) {
  const paid = normalizePayments(payments);
  return {
    accounts: demoAccounts.map(account => ({ ...account, balance: account.balance - demoExpenses.reduce((sum, bill) => sum + (paid[bill.id] === account.id ? bill.amount : 0), 0) })),
    unpaid: demoExpenses.filter(bill => !paid[bill.id]),
    paid
  };
}
export function payAllExpenses(payments, accountId) {
  const snapshot = moneySnapshot(payments);
  const account = snapshot.accounts.find(item => item.id === accountId);
  if (!account) return { error: 'Choose a funding account.' };
  if (!snapshot.unpaid.length) return { error: 'All expenses are already paid.' };
  const total = snapshot.unpaid.reduce((sum, bill) => sum + bill.amount, 0);
  if (account.balance < total) return { error: 'This account has insufficient funds. Choose another account.' };
  return { payments: { ...snapshot.paid, ...Object.fromEntries(snapshot.unpaid.map(bill => [bill.id, accountId])) }, total, count: snapshot.unpaid.length };
}

// A bill is paid as a whole; selected bills can use different accounts in separate batches.
export function paySelectedExpenses(payments, accountId, billIds) {
  const snapshot = moneySnapshot(payments);
  const account = snapshot.accounts.find(item => item.id === accountId);
  if (!account) return { error: 'Choose a funding account.' };
  const unique = [...new Set(billIds)];
  if (!unique.length) return { error: 'Select at least one unpaid bill.' };
  const bills = unique.map(id => snapshot.unpaid.find(bill => bill.id === id));
  if (bills.some(bill => !bill)) return { error: 'One of the selected bills is already paid or unavailable. Review your selection.' };
  const total = bills.reduce((sum, bill) => sum + bill.amount, 0);
  if (account.balance < total) return { error: 'This account cannot cover the selected bills. Choose another account or fewer bills.' };
  return { payments: { ...snapshot.paid, ...Object.fromEntries(unique.map(id => [id, accountId])) }, bills, total, count: bills.length };
}
export function undoBill(payments, billId) {
  const paid = normalizePayments(payments);
  if (!paid[billId]) return { error: 'This bill is not currently paid.' };
  delete paid[billId]; return { payments: paid };
}
export function billStatus(bill, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const part = type => parts.find(p => p.type === type).value;
  const today = Date.UTC(Number(part('year')), Number(part('month')) - 1, Number(part('day')));
  const day = Number(bill.due.match(/\d+/)[0]);
  const days = Math.round((Date.UTC(2026, 10, day) - today) / 86400000);
  return days < 0 ? { label: `Overdue · ${-days} day${days === -1 ? '' : 's'} late`, kind: 'overdue', days } : days === 0 ? { label: 'Due today', kind: 'soon', days } : { label: `Due in ${days} days`, kind: days <= 3 ? 'soon' : 'upcoming', days };
}
