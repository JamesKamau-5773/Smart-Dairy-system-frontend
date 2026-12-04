import { useNavigate } from 'react-router-dom';
import AlertBanner from '../ui/AlertBanner';
import { usePhoneBannerNotice } from '../../hooks/usePhoneBannerNotice';
import { authCopy } from '../../i18n/auth';

const { phoneBanner: copy } = authCopy;

const CONTENT = {
  add: { title: copy.titleAdd, message: copy.messageAdd, action: copy.actionAdd },
  verify: { title: copy.titleVerify, message: copy.messageVerify, action: copy.actionVerify },
};

/**
 * Nudges a signed-in user to add or verify their phone (whether, and dismissal: usePhoneBannerNotice).
 * Always compact; the banner stack's phone layout changes nothing here.
 */
export function PhoneVerificationBannerView({ notice }) {
  const navigate = useNavigate();
  const content = notice && CONTENT[notice.prompt];
  if (!content) return null;

  return (
    <AlertBanner
      type="warning"
      compact
      title={content.title}
      message={content.message}
      action={{ label: content.action, onClick: () => navigate('/verify-phone') }}
      onDismiss={notice.dismiss}
    />
  );
}

/** The phone banner on its own (the app shell places it through ShellBannerStack). */
export default function PhoneVerificationBanner() {
  return <PhoneVerificationBannerView notice={usePhoneBannerNotice()} />;
}
