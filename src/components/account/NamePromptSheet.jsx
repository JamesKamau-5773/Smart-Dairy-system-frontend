import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { authApi } from '../../lib/backendApi';
import { getAccountFlags } from '../../lib/authState';
import { describeProfileError } from '../../lib/profileErrors';
import { isNamePromptPostponed, postponeNamePrompt } from '../../lib/namePrompt';
import { accountCopy } from '../../i18n/account';
import { authCopy } from '../../i18n/auth';
import { TextField } from '../auth/AuthFields';
import AlertBanner from '../ui/AlertBanner';

const copy = accountCopy.namePrompt;

/**
 * Asks an account with no real name for one (`account_flags.name_required`, BR-033) and saves it
 * with PATCH /auth/me. "Later" hides it until the next sign-in. Demo sessions can't save, so they
 * are never asked.
 */
export default function NamePromptSheet() {
  const { currentUser, refreshUser } = useAuth();
  const [postponed, setPostponed] = useState(false);
  const [name, setName] = useState('');
  const [localError, setLocalError] = useState('');

  const save = useMutation({
    mutationFn: (value) => authApi.updateProfile({ name: value }),
    onSuccess: async () => {
      toast.success(copy.saved);
      // The session's name and flags follow from /me.
      await refreshUser().catch(() => {});
    },
  });

  const readOnly = currentUser?.read_only === true || currentUser?.is_demo === true;
  if (!currentUser || readOnly || !getAccountFlags(currentUser).name_required) return null;
  if (postponed || isNamePromptPostponed(currentUser)) return null;

  const errors = save.error ? describeProfileError(save.error) : { fields: {}, general: null };
  const nameError = localError || errors.fields.name;

  const submit = (event) => {
    event.preventDefault();
    const value = name.trim();
    if (!value) {
      setLocalError(authCopy.fields.fullNameRequired);
      return;
    }
    save.mutate(value);
  };

  const later = () => {
    postponeNamePrompt(currentUser);
    setPostponed(true);
  };

  return createPortal(
    // Below the sign-in and farm-unavailable sheets, which come first when both apply.
    <div className="fixed inset-0 z-[9990] flex items-end justify-center bg-ink-900/50 p-4 sm:items-center">
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="name-prompt-title"
        aria-describedby="name-prompt-body"
        onSubmit={submit}
        noValidate
        className="w-full max-w-sm space-y-4 rounded-modal border border-ink/10 bg-white p-6"
      >
        <div>
          <h2 id="name-prompt-title" className="text-section-title text-ink">{copy.title}</h2>
          <p id="name-prompt-body" className="mt-1 text-body text-ink-muted">{copy.body}</p>
        </div>
        {errors.general && <AlertBanner type="danger" message={errors.general} />}
        <TextField
          id="name-prompt-name"
          label={copy.label}
          autoComplete="name"
          maxLength={120}
          value={name}
          onChange={(event) => {
            setLocalError('');
            if (save.isError) save.reset();
            setName(event.target.value);
          }}
          error={nameError}
        />
        <div className="flex flex-col gap-2">
          <button type="submit" disabled={save.isPending} className="btn-command w-full justify-center">
            {save.isPending ? copy.saving : copy.save}
          </button>
          <button type="button" onClick={later} className="w-full rounded-button px-4 py-2 text-control text-ink-muted hover:bg-ink/5">
            {copy.later}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
