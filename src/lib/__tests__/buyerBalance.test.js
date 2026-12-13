import { describe, expect, it } from 'vitest';
import { balanceStatusKey, sortBuyers } from '../buyerBalance';

describe('buyerBalance', () => {
  it('labels a negative balance as in credit, not settled', () => {
    expect(balanceStatusKey(-13290)).toBe('inCredit');
    expect(balanceStatusKey(0)).toBe('settled');
    expect(balanceStatusKey(47640)).toBe('outstanding');
    expect(balanceStatusKey(null)).toBe('unknown');
  });

  it('puts the largest amount owed first and unknown balances last', () => {
    const buyers = [
      { name: 'Amina', account_balance: '1200' },
      { name: 'Baba Wangari', account_balance: '47640' },
      { name: 'St Gerald', account_balance: '-13290' },
      { name: 'Ziwa', account_balance: null },
      { name: 'Chege', account_balance: '1200' },
    ];
    expect(sortBuyers(buyers, 'owed').map((b) => b.name)).toEqual(['Baba Wangari', 'Amina', 'Chege', 'St Gerald', 'Ziwa']);
    expect(sortBuyers(buyers, 'name').map((b) => b.name)).toEqual(['Amina', 'Baba Wangari', 'Chege', 'St Gerald', 'Ziwa']);
    expect(buyers[0].name).toBe('Amina');
  });
});
