import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { paymentClaimsApi } from '../lib/backendApi';
import { getApiErrorMessage } from '../lib/apiErrors';
import { getServerFieldErrors } from '../lib/serverFieldErrors';

/**
 * The platform admin's M-Pesa codes to check. Approving records the payment (the backend adds
 * the paid time); rejecting needs a reason the farm will see. Both re-read the list.
 */
export function usePaymentClaims(status) {
  const queryClient = useQueryClient();
  const listKey = ['platform-payment-claims'];
  const list = useQuery({ queryKey: [...listKey, status], queryFn: () => paymentClaimsApi.list(status) });
  const refresh = () => queryClient.invalidateQueries({ queryKey: listKey });

  const approve = useMutation({ mutationFn: (claimId) => paymentClaimsApi.approve(claimId), onSettled: refresh });
  const reject = useMutation({
    mutationFn: ({ claimId, reason }) => paymentClaimsApi.reject(claimId, reason),
    onSettled: refresh,
  });

  const failed = approve.error ?? reject.error;
  const rejectFieldErrors = reject.error ? getServerFieldErrors(reject.error) : {};

  return {
    claims: list.data ?? [],
    loading: list.isPending,
    loadFailed: list.isError,
    approve: approve.mutate,
    reject: reject.mutate,
    // The claim a decision is being sent for, so only its buttons wait.
    busyId: approve.isPending ? approve.variables : reject.isPending ? reject.variables?.claimId : null,
    rejectReasonError: rejectFieldErrors.reason ?? null,
    errorMessage: failed && !rejectFieldErrors.reason ? getApiErrorMessage(failed) : null,
  };
}
