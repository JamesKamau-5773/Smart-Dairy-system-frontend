import { forwardRef } from 'react';
import { TextField } from '../AuthFields';
import { authCopy } from '../../../i18n/auth';

const { mfa: copy } = authCopy;

/** The 6-digit code from an authenticator app: numeric keypad, digits only, autofill-friendly. */
const OneTimeCodeField = forwardRef(function OneTimeCodeField({ id, value, onValueChange, error, hint = copy.codeHint }, ref) {
  return (
    <TextField
      ref={ref}
      id={id}
      name="code"
      label={copy.codeLabel}
      hint={hint}
      error={error}
      value={value}
      onChange={(event) => onValueChange(event.target.value.replace(/\D/g, '').slice(0, 6))}
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="[0-9]{6}"
      maxLength={6}
      className="tabular-nums"
    />
  );
});

export default OneTimeCodeField;
