// A buyer's balance as the backend sends it, and how the Buyers list labels and orders it.
// Display only: the balance itself is never worked out here.

/** The list orders a farmer can pick: most owed first (default), or by name. */
export const BUYER_SORTS = Object.freeze(['owed', 'name']);

const toAmount = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

/** The buyer's current balance from the API (positive: the buyer owes the farm), or null. */
export const balanceOf = (buyer) => toAmount(buyer?.account_balance ?? buyer?.balance);

/**
 * The label key for a balance: owes the farm (`outstanding`), nothing owed (`settled`), the
 * farm holds the buyer's money (`inCredit`), or `unknown` when the backend sent no balance.
 */
export function balanceStatusKey(balance) {
  if (balance === null) return 'unknown';
  if (balance > 0) return 'outstanding';
  return balance < 0 ? 'inCredit' : 'settled';
}

const byName = (a, b) => String(a?.name ?? '').localeCompare(String(b?.name ?? ''), undefined, { sensitivity: 'base' });

/**
 * A new array of buyers in the chosen order. `owed`: largest balance first, buyers with no
 * balance last, ties by name. `name`: A to Z.
 */
export function sortBuyers(buyers, sort) {
  const list = Array.isArray(buyers) ? [...buyers] : [];
  if (sort === 'name') return list.sort(byName);
  return list.sort((a, b) => {
    const left = balanceOf(a);
    const right = balanceOf(b);
    if (left === null || right === null) return (left === null) - (right === null) || byName(a, b);
    return right - left || byName(a, b);
  });
}
