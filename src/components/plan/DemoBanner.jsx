import { useDemoBannerNotice } from '../../hooks/useDemoBannerNotice';
import { useLeaveDemo } from '../../hooks/useLeaveDemo';
import DemoTimeLeft from './DemoTimeLeft';
import { shellCopy } from '../../i18n/shell';

const { demo: copy } = shellCopy;

/**
 * Tells a visitor on every app page that this is the public demo, with a way to their own farm.
 * Shown only when the backend says `is_demo: true` (useDemoBannerNotice); leaving logs the demo
 * session out first. The time left counts down to the backend's `session_expires_at`, and is left
 * out when it didn't send one. `compact` is the banner stack's phone layout.
 */
export function DemoBannerView({ notice, compact = false }) {
  const leave = useLeaveDemo();
  if (!notice) return null;
  const { expiresAt } = notice;

  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-brand-200 bg-brand-50 px-4 text-body text-brand-900 sm:px-6 ${compact ? 'py-1.5' : 'py-2'}`}>
      {/* Only the message is a live region: the ticking time left would be read out every second. */}
      <p role="status" className="min-w-0 flex-1">{copy.banner}</p>
      {/* Wraps inside the banner on phones: shrink-0 kept it one line wide, past a 390 px screen. */}
      <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
        {expiresAt && <DemoTimeLeft key={expiresAt} expiresAt={expiresAt} />}
        <button type="button" onClick={leave.toLogin} className="rounded-button px-3 py-1.5 text-control text-brand-900 hover:bg-brand-100">
          {copy.logIn}
        </button>
        <button type="button" onClick={leave.toRegister} className="btn-command px-3 py-1.5 text-control">
          {copy.createFarm}
        </button>
      </div>
    </div>
  );
}

/** The demo banner on its own (the app shell places it through ShellBannerStack). */
export default function DemoBanner(props) {
  return <DemoBannerView notice={useDemoBannerNotice()} {...props} />;
}
