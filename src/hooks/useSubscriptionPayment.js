import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { subscriptionPaymentsApi } from '../lib/backendApi';
import { createIdempotencyKey } from '../lib/apiClient';
import { getApiErrorCode, getApiErrorDetails, getApiErrorMessage } from '../lib/apiErrors';
import { getServerFieldErrors } from '../lib/serverFieldErrors';
import { isPaymentPending, nextPollDelay, PAYMENT_POLLING, PAYMENT_STATUS } from '../lib/subscriptionPayment';

// Codes that concern the phone field rather than the whole payment (P3).
const PHONE_CODES = Object.freeze({ MPESA_PHONE_REJECTED: 'phone' });

/** Where the flow stands, for the page to render. */
export const PAY_PHASE = Object.freeze({
  FORM: 'form', // choose and tap Pay
  WAITING: 'waiting', // the prompt is on the phone; reading the payment
  STILL_WAITING: 'still_waiting', // still PENDING after PAYMENT_POLLING.STOP_AFTER_MS: "Check again"
  RESULT: 'result', // PAID, FAILED, EXPIRED or AMOUNT_MISMATCH
});

const pendingPaymentId = (error) => {
  if (getApiErrorCode(error) !== 'SUBSCRIPTION_PAYMENT_PENDING') return null;
  const id = getApiErrorDetails(error).payment_id;
  return id === null || id === undefined ? null : id;
};

/**
 * The M-Pesa payment flow for the subscription page (backend Phase 4, P3 and P4). It alone starts,
 * resumes and follows a payment; the page and its components only render what it returns.
 *
 * - `pay({ plan, phone })`: one tap of Pay. A new Idempotency-Key per tap; a tap while one is being
 *   sent is ignored, so a double tap never prompts the phone twice.
 * - `409 SUBSCRIPTION_PAYMENT_PENDING`: follow that payment (`details.payment_id`), start no other.
 * - Following: reads per lib/subscriptionPayment (PAYMENT_POLLING) while PENDING, stops on any
 *   other status, and on its own after STOP_AFTER_MS (`checkAgain` reads once more).
 * - PAID: the session is read again, for the new period end (and a read-only farm is writable);
 *   `sessionUpdated` says when that read is done.
 * - `notConfigured`: the backend answered MPESA_NOT_CONFIGURED; show the manual instructions.
 */
export function useSubscriptionPayment() {
  const { currentUser, refreshUser } = useAuth();
  const queryClient = useQueryClient();
  const tenantId = currentUser?.tenant_id ?? null;
  // TODO(BR-056): in memory only, so a reload loses a PENDING payment until a tap's 409 names it.
  const [paymentId, setPaymentId] = useState(null);
  const [waitingSince, setWaitingSince] = useState(null);
  const [stoppedPolling, setStoppedPolling] = useState(false);
  // TODO(BR-055): known only after a tap; the session will say so before it.
  const [notConfigured, setNotConfigured] = useState(false);
  const [sessionReadFor, setSessionReadFor] = useState(null);
  const sending = useRef(false);
  const refreshedFor = useRef(null);

  const follow = useCallback((id, payment) => {
    if (payment) queryClient.setQueryData(['subscription-payment', tenantId, id], payment);
    setPaymentId(id);
    setWaitingSince(Date.now());
    setStoppedPolling(false);
  }, [queryClient, tenantId]);

  const start = useMutation({
    mutationFn: ({ plan, phone, idempotencyKey }) => subscriptionPaymentsApi.start({ plan, phone }, idempotencyKey),
    onSuccess: (payment) => {
      if (payment?.id !== null && payment?.id !== undefined) follow(payment.id, payment);
    },
    onError: (error) => {
      if (getApiErrorCode(error) === 'MPESA_NOT_CONFIGURED') setNotConfigured(true);
      const pendingId = pendingPaymentId(error);
      if (pendingId !== null) follow(pendingId);
    },
    onSettled: () => {
      sending.current = false;
    },
  });

  const status = useQuery({
    queryKey: ['subscription-payment', tenantId, paymentId],
    queryFn: () => subscriptionPaymentsApi.get(paymentId),
    enabled: paymentId !== null,
    staleTime: PAYMENT_POLLING.FAST_MS,
    refetchInterval: (query) => {
      if (!isPaymentPending(query.state.data) || waitingSince === null) return false;
      return nextPollDelay(Date.now() - waitingSince) ?? false;
    },
  });
  const payment = paymentId === null ? null : status.data ?? null;
  const pending = isPaymentPending(payment);

  // Stop following on our own once STOP_AFTER_MS has passed with the payment still PENDING.
  useEffect(() => {
    if (waitingSince === null || !pending) return undefined;
    const remaining = PAYMENT_POLLING.STOP_AFTER_MS - (Date.now() - waitingSince);
    const timer = setTimeout(() => setStoppedPolling(true), Math.max(0, remaining));
    return () => clearTimeout(timer);
  }, [waitingSince, pending]);

  // A paid farm's session changes (period end, writable again): read it once per payment.
  useEffect(() => {
    if (payment?.status !== PAYMENT_STATUS.PAID || refreshedFor.current === payment.id) return;
    const { id } = payment;
    refreshedFor.current = id;
    refreshUser().then(() => setSessionReadFor(id)).catch(() => {});
  }, [payment, refreshUser]);

  const { mutate, reset } = start;
  const pay = useCallback(({ plan, phone }) => {
    if (sending.current) return;
    sending.current = true;
    mutate({ plan, phone: phone?.trim() || undefined, idempotencyKey: createIdempotencyKey() });
  }, [mutate]);

  const { refetch } = status;
  const checkAgain = useCallback(() => { refetch(); }, [refetch]);

  const tryAgain = useCallback(() => {
    setPaymentId(null);
    setWaitingSince(null);
    setStoppedPolling(false);
    reset();
  }, [reset]);

  let phase = PAY_PHASE.FORM;
  if (paymentId !== null) {
    if (!payment || pending) phase = stoppedPolling ? PAY_PHASE.STILL_WAITING : PAY_PHASE.WAITING;
    else phase = PAY_PHASE.RESULT;
  }

  // Errors belong to the form; a pending payment being followed is not one.
  const error = phase === PAY_PHASE.FORM ? start.error : null;
  const fieldErrors = error ? getServerFieldErrors(error, { codeFields: PHONE_CODES }) : {};
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;

  return {
    phase,
    payment,
    pay,
    busy: start.isPending,
    checkAgain,
    checking: status.isFetching,
    tryAgain,
    // True once the session was read again after this PAID: its period end is the new one.
    sessionUpdated: payment?.status === PAYMENT_STATUS.PAID && sessionReadFor === payment.id,
    notConfigured,
    notConfiguredMessage: notConfigured ? getApiErrorMessage(start.error) : null,
    fieldErrors,
    errorMessage: error && !notConfigured && !hasFieldErrors ? getApiErrorMessage(error) : null,
  };
}
