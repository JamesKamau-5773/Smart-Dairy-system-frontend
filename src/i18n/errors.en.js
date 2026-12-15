import { SIGN_UP } from './signUp';
/**
 * Words for failed requests, chosen by the backend's error `code` (and per-field reason codes),
 * never by the backend's English `error` text. Read through lib/apiErrors.js (getApiErrorMessage),
 * the plan messages, the offline messages and useServerFieldErrors.
 */
// A wait the backend asked for (429 Retry-After), always relative so nobody has to read a
// clock: seconds under a minute, then whole minutes (rounded up, so a retry is never early).
const tryAgainIn = (seconds) => {
  if (seconds < 60) return `Try again in ${seconds} ${seconds === 1 ? 'second' : 'seconds'}`;
  const minutes = Math.ceil(seconds / 60);
  return `Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
};

// The phone M-Pesa can't prompt: said for the code and for its `fields.phone` reason (Phase 4, P3).
const NOT_MPESA = 'M-Pesa can’t send a payment prompt to this number. Use a Safaricom M-Pesa number.';

export const errorsCopy = {
  network: 'We couldn’t reach the server. Check your connection and try again.',
  generic: 'Something went wrong. Please try again.',
  fallback: 'Could not complete this request. Please try again shortly.',
  // A response with no backend `code` (a proxy or gateway page): 5xx, then anything else.
  server: 'The service is temporarily unavailable. Please try again shortly.',

  tryAgainIn,
  rateLimitedFor: (seconds) => `Too many attempts. ${tryAgainIn(seconds)}.`,

  // The one map from the backend's error `code` (backend docs/contracts/errors.md) to what the
  // farmer reads. Sign-in screens may word a code for their flow (auth copy, errors.byFlow);
  // nowhere else keeps its own map. VALIDATION_ERROR, CONFLICT and UNPROCESSABLE show the
  // backend's own English text to English readers when it is safe, and these words otherwise.
  codes: {
    // General
    VALIDATION_ERROR: 'Some information is missing or needs correction. Review the form fields and try again.',
    UNAUTHENTICATED: 'Your session may have expired. Sign in again, then retry.',
    FORBIDDEN: 'You don’t have access to do that. Check that you’re in the right farm or ask your farm administrator.',
    NOT_FOUND: 'This item may no longer be available. Refresh the page and try again.',
    METHOD_NOT_ALLOWED: 'This action isn’t available here. Refresh the page and try again.',
    CONFLICT: 'A record with these details already exists. Check the existing records and try again.',
    PAYLOAD_TOO_LARGE: 'This file is too large. Choose a smaller one and try again.',
    UNSUPPORTED_MEDIA_TYPE: 'This kind of file can’t be sent here. Choose another file.',
    UNPROCESSABLE: 'Some information is missing or needs correction. Review the form fields and try again.',
    RATE_LIMITED: 'Too many attempts were made. Wait a moment, then try again.',
    INTERNAL_ERROR: 'Something went wrong on our side. Please try again.',
    UPSTREAM_ERROR: 'A service we rely on didn’t answer. Please try again shortly.',
    SERVICE_UNAVAILABLE: 'The service is temporarily unavailable. Please try again shortly.',

    // Account
    INVALID_CREDENTIALS: 'That phone number or email and password don’t match. Check them and try again. If you were invited, activate your account from the invite link first.',
    ACCOUNT_DISABLED: 'This account has been disabled. Contact your farm owner or administrator.',
    PASSWORD_RESET_REQUIRED: 'Set a new password to continue.',
    PHONE_VERIFICATION_REQUIRED: 'Verify your phone number to continue.',
    WEAK_PASSWORD: 'Choose a stronger password.',
    PASSWORD_MISMATCH: 'The passwords don’t match.',
    INVALID_CURRENT_PASSWORD: 'That isn’t your current password.',
    INVALID_PHONE: 'Enter a Kenyan mobile number, for example 0712 345 678.',
    PHONE_REQUIRED: 'Add your phone number to continue.',
    EMAIL_REQUIRED: 'Add your email address to continue.',
    PHONE_IN_USE: 'Another account already uses this phone number.',
    EMAIL_IN_USE: 'Another account already uses this email.',
    NAME_REQUIRED: 'Enter a name.',
    NAME_IS_PHONE: 'Enter a name, not a phone number.',
    MEMBER_ROLE_REQUIRED: 'Choose a role for this person.',
    MEMBER_ROLE_NOT_ASSIGNABLE: 'You can’t give this role. Choose one of the roles offered.',
    DUPLICATE_ACCOUNT: 'An account with these details already exists. Log in instead.',
    DUPLICATE_FIELD: 'Another account already uses this phone number or email.',
    PHONE_ALREADY_VERIFIED: 'This phone number is already verified.',
    EMAIL_ALREADY_VERIFIED: 'This email address is already verified.',
    RESET_TOKEN_INVALID: 'This reset link is invalid or has expired. Request a new one.',
    VERIFICATION_TOKEN_INVALID: 'This verification link is invalid or has expired.',
    SIGNUP_SESSION_EXPIRED: 'Your Google sign-in took too long. Please continue with Google again.',
    LAST_LOGIN_METHOD: 'This is your only way to sign in, so it can’t be removed. Add another one first.',
    CHANNEL_DISABLED: 'That option isn’t available right now. Choose another one.',
    FORBIDDEN_TARGET: 'You can’t do this for that account.',
    INVALID_FARM: 'That farm isn’t part of your account.',
    BOOTSTRAP_UNAVAILABLE: 'Initial platform setup is no longer available. Sign in with the platform administrator account.',
    INVALID_BOOTSTRAP_KEY: 'The owner setup code could not be verified. Check the code provided by your platform administrator and try again.',
    GOOGLE_UNAVAILABLE: 'Google sign-in isn’t available right now. Log in with your phone number instead.',
    GOOGLE_CANCELLED: 'Google sign-in was cancelled.',
    GOOGLE_STATE_MISMATCH: 'That sign-in attempt expired. Please continue with Google again.',
    GOOGLE_EMAIL_UNVERIFIED: 'Your Google email isn’t verified yet. Verify it with Google, or log in with your phone number.',
    GOOGLE_ALREADY_LINKED: 'This Google account is already linked to a different Maziwa Smart account.',

    // Platform admin
    MFA_REQUIRED: 'Finish two-step sign-in to continue.',
    MFA_NOT_AVAILABLE: 'Two-step sign-in is only for the platform admin.',
    MFA_NOT_CONFIGURED: 'Two-step sign-in isn’t set up on the server yet. Ask the person who runs the server to configure it.',
    MFA_ALREADY_ENROLLED: 'An authenticator app is already set up for this account.',
    MFA_ENROLLMENT_NOT_STARTED: 'Start the setup again to get a new code.',
    MFA_NOT_ENROLLED: 'Set up an authenticator app first.',
    MFA_INVALID_CODE: 'That code isn’t right. Check that the time on your phone is correct, then try again.',
    PLATFORM_SCOPE: 'The platform admin account can’t use farm pages.',
    PLATFORM_ADMIN_REQUIRED: 'Only the platform admin can do this.',

    // Demo
    DEMO_UNAVAILABLE: 'The demo farm is being prepared. Please try again in a minute.',

    // Requests
    INVALID_IDEMPOTENCY_KEY: 'This couldn’t be saved. Please try again.',
    IDEMPOTENCY_KEY_REUSED: 'These details changed while the first save was still being sent. Check the record, then save again.',
    IDEMPOTENCY_IN_PROGRESS: 'This is still being saved. Wait a moment before trying again.',
    INVALID_PERIOD: 'Choose a week, a month or a year.',
    INVALID_ANCHOR: 'Choose a valid date.',
    INVALID_LEVELS: 'These totals couldn’t be loaded. Refresh the page and try again.',

    // Farm records
    DUPLICATE_MILK_ENTRY: 'This cow already has a milk record for that date and session. Edit that record instead.',
    WITHDRAWAL_ACTIVE: 'This cow’s milk is in a withdrawal period. Give a reason to release it.',
    INSUFFICIENT_STOCK: 'There isn’t enough stock for this. Restock or use a smaller amount.',
    STOCK_CHANGE_REQUIRES_MOVEMENT: 'Stock changes only through Restock, Use or Stock Count, so every change is recorded.',
    ITEM_IN_USE: 'This item is used by mixes, batches or stock history, so it can’t be deleted. Archive it instead to hide it and keep its history.',
    CUSTOMER_HAS_HISTORY: 'This customer has deliveries or payments, so they can’t be deleted. Archive them instead.',
    CUSTOMER_HAS_BALANCE: 'This customer still has a balance. Settle or write it off before deleting them.',
    STATEMENT_LINK_INVALID: 'This statement link is no longer available. Ask the farm for a new one.',
    ATTACHMENT_LIMIT: 'This entry already has the most receipt photos allowed. Remove one to add another.',

    // Staff
    HAS_HISTORY: 'This employee has records, so they can’t be deleted. Offboard them instead.',
    LOAN_OUTSTANDING: 'This employee still owes advances. Record the repayment, or recover it in a final payroll, before they leave.',
    EMPLOYEE_OFFBOARDED: 'Advances can’t be given to someone who has left.',
    ALREADY_OFFBOARDED: 'This employee has already left.',
    BALANCE_CHANGE_REQUIRES_ADVANCE: 'Change the advance balance by giving an advance or recording a repayment.',
    PAYROLL_NOT_FINALIZED: 'Payslips are ready once the payroll run is finalised.',

    // Files
    STORAGE_UNAVAILABLE: 'The file couldn’t be stored, so nothing was saved. Please try again.',
    STORAGE_NOT_CONFIGURED: 'File uploads aren’t set up on the server yet, so nothing was saved.',
    FILE_NOT_AVAILABLE: 'This file isn’t available.',

    // Subscription payment by M-Pesa (backend Phase 4, P5). Nothing is charged on any of these.
    SUBSCRIPTION_PAYMENT_PENDING: 'A payment is already waiting for an answer on the phone. Check the phone, or try again in a few minutes.',
    MPESA_REQUEST_FAILED: 'M-Pesa could not start the payment. Nothing was charged; please try again.',
    MPESA_PHONE_REJECTED: NOT_MPESA,
    MPESA_NOT_CONFIGURED: 'M-Pesa payments are not available right now. Please try again later.',
    MANUAL_PAYMENT_NOT_CONFIGURED: 'Payment details are not set up yet. Please try again later.',
    PAYMENT_CLAIM_PENDING: 'An M-Pesa code is already waiting for confirmation. You can send another once it is checked.',
    PAYMENT_CLAIM_DUPLICATE_CODE: 'This M-Pesa code has already been sent.',
    PAYMENT_CLAIM_BELOW_QUOTE: 'The amount is less than the price of the plan.',
    PAYMENT_CLAIM_ALREADY_DECIDED: 'This payment was already confirmed or rejected.',
  },

  // A 500 also shows the request's X-Request-ID, so the farmer can quote it to support.
  reference: (requestId) => `Reference: ${requestId}`,
  fileUnavailable: 'File not available',

  plan: {
    SUBSCRIPTION_READ_ONLY: 'This wasn’t saved. Your farm’s subscription has ended, so its records can be viewed but not changed. Your records are safe.',
    SUBSCRIPTION_NOT_STARTED: 'This wasn’t saved. Your farm starts when the owner verifies their phone number; until then you can view records but not change them.',
    DEMO_READ_ONLY: `This is a demo. ${SIGN_UP.en.label} to save your own records.`,
    DEMO_FEATURE_UNAVAILABLE: `This isn’t available in the demo. ${SIGN_UP.en.label} to use it.`,
  },

  offline: {
    queued: 'Saved on this phone. It will be sent when you’re back online.',
    failed: (whatDidNotHappen) => `No internet connection. ${whatDidNotHappen} Try again when you’re back online.`,
  },

  // Per-field reasons, by the reason code the backend sends in `fields` (e.g. `{ amount: 'required' }`).
  fieldReasons: {
    required: 'This is required.',
    invalid: 'Check this value.',
    too_long: 'This is too long.',
    is_phone: 'Enter a name, not a phone number.',
    not_assignable: 'You can’t give this role. Choose one of the roles offered.',
    too_short: 'This is too short.',
    too_large: 'This is too large.',
    too_small: 'This is too small.',
    must_be_positive: 'Enter a number above 0.',
    in_future: 'This date can’t be in the future.',
    duplicate: 'This is already used.',
    not_found: 'This no longer exists. Choose another.',
    not_mpesa: NOT_MPESA,
    below_quote: 'This is less than the price of the plan.',
  },
  checkField: 'Check this field.',
  checkRow: 'Check this row.',

  // Form checks done on the phone before anything is sent (lib/validation.js).
  rules: {
    required: 'This field is required',
    email: 'Please enter a valid email address',
    minLength: (min) => `Minimum ${min} characters required`,
    maxLength: (max) => `Maximum ${max} characters allowed`,
    numeric: 'Please enter a valid number',
    positiveNumber: 'Must be a positive number',
    date: 'Please enter a valid date',
    futureDate: 'Date must be in the future',
    pastDate: 'Date must be in the past or today',
    phoneNumber: 'Please enter a valid phone number',
    checkForm: 'Please check the form for errors',
    mpesaCode: 'M-Pesa codes have 10 letters and numbers, for example SBK7X2Y9QZ. Copy it from the M-Pesa SMS.',
  },
};
