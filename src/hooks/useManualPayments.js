import { useCallback, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { manualPaymentsApi } from '../lib/backendApi';
import { getApiErrorMessage } from '../lib/apiErrors';
import { pendingClaim } from '../lib/manualPayment';
import { getServerFieldErrors } from '../lib/serverFieldErrors';

/**
 * Paying by M-Pesa outside the app, for the subscription page. It alone reads where to send the
 * money and the farm's claims, and sends the M-Pesa code; the page only renders what it returns.
 *
 * - `enabled`: only for whoever may pay (`subscription.pay`); the backend refuses everyone else.
 * - `promptAvailable`: whether the in-app M-Pesa prompt is set up (null until read, or if the read failed).
 * - `submit({ plan, mpesa_code, amount_kes, paid_on })`: one tap; a tap while one is being sent is ignored.
 *   A claim adds no paid time; the session changes only once the platform admin confirms it.
 */
export function useManualPayments({ enabled }) {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ['subscription-manual-payments', currentUser?.tenant_id ?? null];
  const sending = useRef(false);

  const read = useQuery({ queryKey, queryFn: () => manualPaymentsApi.list(), enabled, staleTime: 30_000 });
  const send = useMutation({
    mutationFn: (body) => manualPaymentsApi.submit(body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
    onSettled: () => {
      sending.current = false;
    },
  });

  const { mutate } = send;
  const submit = useCallback((body) => {
    if (sending.current) return;
    sending.current = true;
    mutate(body);
  }, [mutate]);

  const claims = read.data?.claims ?? [];
  const fieldErrors = send.error ? getServerFieldErrors(send.error) : {};
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;

  return {
    loading: enabled && read.isPending,
    readFailed: read.isError,
    instructions: read.data?.instructions ?? null,
    promptAvailable: read.isSuccess ? read.data.promptAvailable : null,
    claims,
    pendingClaim: pendingClaim(claims),
    submit,
    busy: send.isPending,
    fieldErrors,
    errorMessage: send.error && !hasFieldErrors ? getApiErrorMessage(send.error) : null,
  };
}
