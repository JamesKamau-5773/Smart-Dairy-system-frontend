import { useCallback, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { subscriptionPaymentsApi } from '../lib/backendApi';
import { createIdempotencyKey } from '../lib/apiClient';
import { getApiErrorCode, getApiErrorMessage } from '../lib/apiErrors';
import { getServerFieldErrors } from '../lib/serverFieldErrors';

// Codes that concern the phone field rather than the whole payment (P3).
const PHONE_CODES = Object.freeze({ MPESA_PHONE_REJECTED: 'phone' });

/**
 * The M-Pesa payment flow for the subscription page (backend Phase 4). It alone starts a payment;
 * the page and its components only render what it returns.
 *
 * - `pay({ plan, phone })`: one tap of Pay. A new Idempotency-Key per tap; a tap while one is
 *   being sent is ignored, so a double tap never prompts the phone twice.
 * - `notConfigured`: the backend answered MPESA_NOT_CONFIGURED; show the manual instructions.
 */
export function useSubscriptionPayment() {
  const [payment, setPayment] = useState(null);
  const [notConfigured, setNotConfigured] = useState(false);
  const sending = useRef(false);

  const start = useMutation({
    mutationFn: ({ plan, phone, idempotencyKey }) => subscriptionPaymentsApi.start({ plan, phone }, idempotencyKey),
    onSuccess: setPayment,
    onError: (error) => {
      if (getApiErrorCode(error) === 'MPESA_NOT_CONFIGURED') setNotConfigured(true);
    },
    onSettled: () => {
      sending.current = false;
    },
  });

  const { mutate } = start;
  const pay = useCallback(({ plan, phone }) => {
    if (sending.current) return;
    sending.current = true;
    mutate({ plan, phone: phone?.trim() || undefined, idempotencyKey: createIdempotencyKey() });
  }, [mutate]);

  const error = start.error;
  const fieldErrors = error ? getServerFieldErrors(error, { codeFields: PHONE_CODES }) : {};
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;

  return {
    pay,
    busy: start.isPending,
    payment,
    notConfigured,
    notConfiguredMessage: notConfigured ? getApiErrorMessage(error) : null,
    fieldErrors,
    errorMessage: error && !notConfigured && !hasFieldErrors ? getApiErrorMessage(error) : null,
  };
}
