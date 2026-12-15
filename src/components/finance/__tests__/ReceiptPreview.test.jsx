import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ReceiptPreview from '../ReceiptPreview';
import { financeCopy } from '../../../i18n/finance';

const setOnline = (value) => Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => value });

afterEach(() => {
  cleanup();
  setOnline(true);
});

const receipt = {
  receipt_number: 'RCPT-2026-000014',
  status: 'ISSUED',
  amount: 5000,
  issued_at: '2026-10-22T17:58:00+03:00',
  transaction_date: '2026-10-22T17:58:00+03:00',
  tenant: { name: 'Kamau’s Farm Tenant' },
  farm: { name: 'Kamau’s Farm' },
  counterparty_name: 'Water Hotel',
  category: 'Milk Sale',
  payment_method: 'M-Pesa',
  payment_reference: '67ywtghi88w8778hsu8',
};

const open = (overrides = {}, props = {}) => render(
  <ReceiptPreview isOpen receipt={{ ...receipt, ...overrides }} onClose={() => {}} onDownload={() => {}} onShare={() => {}} {...props} />
);
const copy = financeCopy.receipt;
const button = (name) => screen.getByRole('button', { name });

describe('ReceiptPreview', () => {
  it('shows the receipt as the backend sent it: number, amount, parties and details', () => {
    open();
    expect(screen.getByText('RCPT-2026-000014')).toBeTruthy();
    expect(screen.getByText('Kamau’s Farm Tenant')).toBeTruthy();
    expect(screen.getByText('Kamau’s Farm')).toBeTruthy();
    expect(screen.getByText('Water Hotel')).toBeTruthy();
    expect(screen.getByText('67ywtghi88w8778hsu8')).toBeTruthy();
    expect(screen.getByText('Issued').className).not.toContain('line-through');
  });

  it('marks a voided receipt in red and strikes through its amount', () => {
    open({ status: 'VOIDED' });
    expect(screen.getByText('Voided').className).toContain('text-danger');
    // The modal renders in a portal, outside the test's container.
    expect(document.body.querySelector('.line-through')).toBeTruthy();
  });

  it('says "Not recorded" for missing values, never a guess', () => {
    open({ counterparty_name: null, payment_method: null, payment_reference: null });
    expect(screen.getAllByText('Not recorded').length).toBe(3);
  });

  it('shows the farm name once when the account has the same name', () => {
    open({ tenant: { name: 'Silato Farm' }, farm: { name: 'Silato Farm' } });
    expect(screen.getAllByText('Silato Farm').length).toBe(1);
  });

  it.each(['ISSUED', 'VOIDED'])('Share and Download hand a %s receipt to their actions', (status) => {
    const onShare = vi.fn();
    const onDownload = vi.fn();
    open({ status }, { onShare, onDownload });

    fireEvent.click(button(copy.share));
    fireEvent.click(button(copy.download));
    expect(onShare).toHaveBeenCalledTimes(1);
    expect(onDownload).toHaveBeenCalledTimes(1);
  });

  it('turns Share off while it is preparing the PDF', () => {
    open({}, { isSharing: true });
    expect(button(copy.preparing).disabled).toBe(true);
    expect(button(copy.download).disabled).toBe(false);
  });

  it('turns Download and Share off offline, and says why', () => {
    setOnline(false);
    const onShare = vi.fn();
    open({}, { onShare });

    expect(button(copy.share).disabled).toBe(true);
    expect(button(copy.download).disabled).toBe(true);
    expect(screen.getByText(copy.onlineOnly)).toBeTruthy();
    fireEvent.click(button(copy.share));
    expect(onShare).not.toHaveBeenCalled();
  });

  it('keeps Download and Share on, with no offline note, while online', () => {
    setOnline(true);
    open();
    expect(button(copy.share).disabled).toBe(false);
    expect(screen.queryByText(copy.onlineOnly)).toBeNull();
  });
});
