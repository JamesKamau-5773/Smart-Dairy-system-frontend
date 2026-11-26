import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AttachmentThumb from '../AttachmentThumb';
import CowPhoto from '../../ui/CowPhoto';

void React;

const api = vi.hoisted(() => ({ fetchAttachment: vi.fn() }));
vi.mock('../../../lib/backendApi', () => ({ financeApi: api }));
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => ({ currentUser: null }) }));

const notAvailable = () => Object.assign(new Error('HTTP 404'), {
  response: { status: 404, data: { code: 'FILE_NOT_AVAILABLE', error: 'Resource not found.' }, headers: {} },
});

const renderThumb = () => render(
  <QueryClientProvider client={new QueryClient()}>
    <AttachmentThumb attachment={{ url: '/uploads/receipt-9.jpg', filename: 'receipt-9.jpg' }} />
  </QueryClientProvider>,
);

describe('a stored file that is gone (404 FILE_NOT_AVAILABLE)', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('shows a plain placeholder for a receipt, and doesn’t ask again', async () => {
    api.fetchAttachment.mockRejectedValue(notAvailable());
    renderThumb();

    expect(await screen.findByText('File not available')).toBeTruthy();
    expect(api.fetchAttachment).toHaveBeenCalledTimes(1);
  });

  it('shows the cow’s placeholder where the photo would be', () => {
    render(<CowPhoto src="/uploads/gone.jpg" alt="Neema" size={64} fallback={<span>NE</span>} />);
    fireEvent.error(screen.getByAltText('Neema'));

    expect(screen.queryByAltText('Neema')).toBeNull();
    expect(screen.getByText('NE')).toBeTruthy();
  });
});
