import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import EmployeeDrawer from '../EmployeeDrawer';

void React;

afterEach(cleanup);

const staff = {
  id: 7,
  name: 'Dominic Kamau',
  fullName: 'Dominic Kamau',
  role: 'Farm Hand',
  phoneNumber: '0712345678',
  status: 'ACTIVE',
  baseSalary: 7000,
};

describe('EmployeeDrawer profile form', () => {
  it('formats and submits the employee phone using the backend canonical value', async () => {
    const onSaveProfile = vi.fn();

    render(
      <EmployeeDrawer
        isOpen
        staff={staff}
        onClose={vi.fn()}
        onSaveProfile={onSaveProfile}
        onSaveFinancials={vi.fn()}
        onSaveMedical={vi.fn()}
      />
    );

    expect(screen.getByLabelText(/phone number/i).value).toBe('0712 345 678');
    expect(screen.getByLabelText(/job role/i).value).toBe('FARM_HAND');

    fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: '0712' } });
    fireEvent.click(screen.getByRole('button', { name: /save profile/i }));
    expect(await screen.findByText(/enter a valid kenyan mobile number/i)).toBeTruthy();
    expect(onSaveProfile).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: '+254712345678' } });
    fireEvent.click(screen.getByRole('button', { name: /save profile/i }));

    await waitFor(() => expect(onSaveProfile).toHaveBeenCalledWith(7, expect.objectContaining({
      name: 'Dominic Kamau',
      role: 'FARM_HAND',
      phoneNumber: '254712345678',
      status: 'ACTIVE',
    })));
  });
});
describe('EmployeeDrawer: the backend’s field reasons on a refused save', () => {
  it('marks an unreadable leave date and a phone number as the name under their fields', async () => {
    const refused = Object.assign(new Error('400'), { response: { status: 400, headers: {}, data: {
      code: 'VALIDATION_ERROR', error: 'leaveStartDate must be in YYYY-MM-DD format.', fields: { leaveStartDate: 'invalid', name: 'is_phone' },
    } } });
    const onSaveProfile = vi.fn().mockRejectedValue(refused);
    render(
      <EmployeeDrawer
        isOpen
        staff={{ ...staff, status: 'ON_LEAVE', leaveStartDate: '2026-11-01', leaveEndDate: '2026-11-20' }}
        onClose={vi.fn()}
        onSaveProfile={onSaveProfile}
        onSaveFinancials={vi.fn()}
        onSaveMedical={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /save profile/i }));

    await waitFor(() => expect(onSaveProfile).toHaveBeenCalled());
    expect(await screen.findByText('Check this value.')).toBeTruthy();
    expect(screen.getByLabelText(/^Leave start/).getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('Enter a name, not a phone number.')).toBeTruthy();
  });
});

describe('EmployeeDrawer pay tab (BR-042)', () => {
  it('marks a base salary the backend refuses, from fields', async () => {
    const refused = Object.assign(new Error('400'), { response: { status: 400, headers: {}, data: { code: 'VALIDATION_ERROR', error: 'base_salary cannot be negative.', fields: { base_salary: 'invalid' } } } });
    const onSaveFinancials = vi.fn().mockRejectedValue(refused);
    render(<EmployeeDrawer isOpen staff={staff} onClose={vi.fn()} onSaveProfile={vi.fn()} onSaveFinancials={onSaveFinancials} onSaveMedical={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Financials' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Apply financial changes' }));

    await waitFor(() => expect(onSaveFinancials).toHaveBeenCalled());
    expect(await screen.findByText('Check this value.')).toBeTruthy();
    expect(screen.getByLabelText(/^Base salary/i).getAttribute('aria-invalid')).toBe('true');
  });
});

