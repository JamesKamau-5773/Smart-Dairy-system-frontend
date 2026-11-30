import { useState } from 'react';
import AlertBanner from '../../components/ui/AlertBanner';
import InviteClaimPreview from '../../components/auth/InviteClaimPreview';
import { useAuth } from '../../contexts/AuthContext';
import { getApiErrorMessage, onboardingApi } from '../../lib/backendApi';
import { getServerFieldErrors } from '../../lib/serverFieldErrors';
import { describeImportRowError } from '../../lib/importRowErrors';
import { assignableRoleOptions } from '../../lib/staffOnboarding';
import { formatKenyanPhoneInput, normalizeKenyanPhone } from '../../lib/phone';
import { authCopy } from '../../i18n/auth';
import FieldError from '../../components/ui/FieldError';
import { fieldErrorProps } from '../../components/ui/fieldErrorProps';
import { adminCopy } from '../../i18n/admin';

const copy = adminCopy.members;

// The CSV columns a row error can name, in the words of this form's own fields.
const csvFieldLabels = {
  get full_name() { return copy.fullName; },
  get phone_number() { return copy.phone; },
  get role() { return copy.role; },
};

export default function CooperativeAdminOnboardingPage() {
  const { currentUser } = useAuth();
  const roleOptions = assignableRoleOptions(currentUser);
  // Farm hand first when the backend lets this user give it, else the first role it lists.
  const initialRole = roleOptions.some((option) => option.value === 'FARM_HAND') ? 'FARM_HAND' : (roleOptions[0]?.value ?? '');
  const [manualInvite, setManualInvite] = useState({
    full_name: '',
    email: '',
    phone_number: '',
    role: initialRole,
  });
  const [csvFile, setCsvFile] = useState(null);
  const [createdInvite, setCreatedInvite] = useState(null);
  const [isInviting, setIsInviting] = useState(false);
  const [isUploadingCsv, setIsUploadingCsv] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [phoneError, setPhoneError] = useState('');
  const [nameError, setNameError] = useState('');
  const [roleError, setRoleError] = useState('');
  // Fills CSV rows with no role; '' sends none, so such rows are refused (BR-043).
  const [csvDefaultRole, setCsvDefaultRole] = useState('');
  const [defaultRoleError, setDefaultRoleError] = useState('');
  // Rows of the last CSV import the backend didn't add, in its words (`errors`).
  const [csvRowErrors, setCsvRowErrors] = useState([]);

  const handleManualInvite = async (event) => {
    event.preventDefault();
    setMessage({ type: '', text: '' });
    setNameError('');
    setRoleError('');
    if (!manualInvite.full_name.trim()) {
      setNameError(authCopy.fields.fullNameRequired);
      return;
    }
    const phoneNumber = normalizeKenyanPhone(manualInvite.phone_number);
    if (!phoneNumber) {
      setPhoneError(authCopy.fields.phoneInvalid);
      return;
    }
    setIsInviting(true);

    try {
      const invite = await onboardingApi.inviteMember({
        ...manualInvite,
        full_name: manualInvite.full_name.trim(),
        // Optional: the phone is the member's required contact (as on the backend).
        email: manualInvite.email.trim() || undefined,
        phone_number: phoneNumber,
      });

      setCreatedInvite(invite);
      setManualInvite({ full_name: '', email: '', phone_number: '', role: initialRole });
      setMessage({ type: 'success', text: copy.inviteCreated });
    } catch (error) {
      // Each field the backend names is marked: the name (BR-033), the phone, the role (BR-043).
      const fieldErrors = getServerFieldErrors(error);
      if (fieldErrors.full_name) setNameError(fieldErrors.full_name);
      if (fieldErrors.phone_number) setPhoneError(fieldErrors.phone_number);
      if (fieldErrors.role) setRoleError(fieldErrors.role);
      if (!fieldErrors.full_name && !fieldErrors.phone_number && !fieldErrors.role) {
        setMessage({ type: 'danger', text: getApiErrorMessage(error, copy.inviteFailed) });
      }
    } finally {
      setIsInviting(false);
    }
  };

  const handleCsvUpload = async (event) => {
    event.preventDefault();

    if (!csvFile) {
      setMessage({ type: 'danger', text: copy.needCsv });
      return;
    }

    setMessage({ type: '', text: '' });
    setCsvRowErrors([]);
    setDefaultRoleError('');
    setIsUploadingCsv(true);
    const form = event.currentTarget;

    try {
      // A row's own role wins; the default role (when chosen) fills rows without one (BR-043).
      const result = await onboardingApi.importMembersCsv(csvFile, csvDefaultRole ? { default_role: csvDefaultRole } : {});
      setCsvFile(null);
      form.reset();
      const rowErrors = Array.isArray(result?.errors) ? result.errors : [];
      setCsvRowErrors(rowErrors);
      setMessage(rowErrors.length
        ? { type: 'warning', text: copy.csvPartly(result?.created_count ?? 0, rowErrors.length) }
        : { type: 'success', text: copy.csvDone(result?.created_count ?? 0) });
    } catch (error) {
      // A default role this user may not give refuses the whole file, marked on the control.
      const fieldErrors = getServerFieldErrors(error);
      if (fieldErrors.default_role) setDefaultRoleError(fieldErrors.default_role);
      else setMessage({ type: 'danger', text: getApiErrorMessage(error, copy.csvFailed) });
    } finally {
      setIsUploadingCsv(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-10rem)] rounded-2xl border border-[#602f1f]/10 bg-[linear-gradient(135deg,#fff4ec_0%,#fff8ea_36%,#f2f4ff_100%)] p-4 md:p-8">
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#7a3e1f]/20 bg-white/90 p-6 ">
          <header className="mb-5">
            <p className="inline-flex items-center rounded-full bg-[#7a3e1f]/10 px-3 py-1 text-label text-[#5a2e16]">

    {copy.manualBadge}
            </p>
            <h1 className="mt-4 text-page-title text-[#3d1f11]">{copy.title}</h1>
            <p className="mt-2 text-body text-[#6b3f2a]">{copy.subtitle}</p>
          </header>

          <form onSubmit={handleManualInvite} className="space-y-4">
            <label className="block text-field-label text-ink-muted">
              {copy.fullName}
              <input
                id="member-invite-name"
                className="input-machined w-full text-control mt-2"
                value={manualInvite.full_name}
                onChange={(event) => {
                  setNameError('');
                  setManualInvite((prev) => ({ ...prev, full_name: event.target.value }));
                }}
                placeholder="Njeri Maina"
                autoComplete="name"
                required
                {...fieldErrorProps('member-invite-name', nameError)}
              />
              <FieldError id="member-invite-name" message={nameError} />
            </label>

            <label className="block text-field-label text-ink-muted">
              {copy.email}
              <div className="relative mt-2">
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  className="input-machined w-full text-control"
                  value={manualInvite.email}
                  onChange={(event) => setManualInvite((prev) => ({ ...prev, email: event.target.value }))}
                  placeholder="member@cooperative.org"
                />
              </div>
            </label>

            <label className="block text-field-label text-ink-muted">
              {copy.phone}
              <input
                id="member-invite-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                className="input-machined w-full text-control mt-2"
                value={manualInvite.phone_number}
                onChange={(event) => {
                  setPhoneError('');
                  setManualInvite((prev) => ({ ...prev, phone_number: formatKenyanPhoneInput(event.target.value) }));
                }}
                placeholder={authCopy.fields.phonePlaceholder}
                required
                {...fieldErrorProps('member-invite-phone', phoneError)}
              />
              <FieldError id="member-invite-phone" message={phoneError} />
            </label>

            <label className="block text-field-label text-ink-muted">
              {copy.role}
              <select
                id="member-invite-role"
                className="input-machined w-full text-control mt-2"
                value={manualInvite.role}
                onChange={(event) => {
                  setRoleError('');
                  setManualInvite((prev) => ({ ...prev, role: event.target.value }));
                }}
                {...fieldErrorProps('member-invite-role', roleError)}
              >
                {roleOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
              <FieldError id="member-invite-role" message={roleError} />
              <span className="mt-2 block text-meta normal-case text-[#79513c]">
                {roleOptions.find((option) => option.value === manualInvite.role)?.description}
              </span>
            </label>

            <InviteClaimPreview
              invite={createdInvite}
              title={copy.linkTitle}
              description={copy.linkText}
            />

            <button type="submit" className="btn-command w-full" disabled={isInviting}>
              {isInviting ? copy.sending : copy.send}
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-[#224f87]/20 bg-white/90 p-6 ">
          <header className="mb-5">
            <p className="inline-flex items-center rounded-full bg-[#224f87]/10 px-3 py-1 text-label text-[#1d4370]">

    {copy.bulkBadge}
            </p>
            <h2 className="mt-4 text-section-title text-[#132f4f]">{copy.csvTitle}</h2>
            <p className="mt-2 text-body text-[#35577d]">{copy.csvText}</p>
          </header>

          <form onSubmit={handleCsvUpload} className="space-y-4">
            <label className="block text-field-label text-ink-muted">
              {copy.defaultRole}
              <select
                id="csv-default-role"
                className="input-machined w-full text-control mt-2"
                value={csvDefaultRole}
                onChange={(event) => { setDefaultRoleError(''); setCsvDefaultRole(event.target.value); }}
                aria-describedby={defaultRoleError ? 'csv-default-role-error' : 'csv-default-role-hint'}
                aria-invalid={defaultRoleError ? true : undefined}
              >
                <option value="">{copy.noDefaultRole}</option>
                {roleOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
              <FieldError id="csv-default-role" message={defaultRoleError} />
              <span id="csv-default-role-hint" className="mt-2 block text-meta normal-case text-ink-muted">{copy.defaultRoleHint}</span>
            </label>

            <label className="block text-field-label text-ink-muted">
              {copy.csvFile}
              <div className="mt-2 flex w-full items-center justify-between rounded-lg border border-dashed border-[#224f87]/35 bg-[#f8fbff] px-4 py-4">
                <div>
                  <p className="text-body-strong text-[#112740]">{csvFile?.name || copy.noFile}</p>
                  <p className="text-meta text-[#446687]">{copy.accepted}</p>
                </div>
                <label className="btn-secondary cursor-pointer">
                  {copy.chooseFile}
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    onChange={(event) => setCsvFile(event.target.files?.[0] || null)}
                  />
                </label>
              </div>
            </label>

            <button type="submit" className="btn-command w-full" disabled={isUploadingCsv}>
              {isUploadingCsv ? copy.uploading : copy.import}
            </button>
          </form>
        </section>
      </div>

      {message.text && (
        <div className="mx-auto mt-6 max-w-6xl">
          <AlertBanner type={message.type || 'info'} title={copy.statusTitle} message={message.text} onDismiss={() => setMessage({ type: '', text: '' })} />
          {csvRowErrors.length > 0 && (
            <ul className="mt-3 space-y-1 text-body text-ink" aria-label={copy.csvRowErrorsLabel}>
              {csvRowErrors.map((rowError) => (
                <li key={`${rowError.row}-${rowError.code ?? rowError.error}`}>{copy.csvRow(rowError.row, describeImportRowError(rowError, csvFieldLabels))}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
