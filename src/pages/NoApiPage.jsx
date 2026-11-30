import BrandLogo from '../components/brand/BrandLogo';
import { previewCopy as copy } from '../i18n/preview';

/**
 * The only screen a preview build without an API shows on app routes (ENVIRONMENTS.preview in
 * src/site/config.js). main.jsx renders it instead of the app, so nothing that calls an API
 * mounts. The public pages are static HTML and work as usual.
 */
export default function NoApiPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-warm p-4">
      <section aria-labelledby="no-api-title" className="mx-auto w-full max-w-md rounded-card border border-ink/10 bg-surface p-6 text-center sm:p-8">
        <BrandLogo variant="mascot" size={96} decorative className="mx-auto mb-4" />
        <h1 id="no-api-title" className="text-page-title text-ink">{copy.title}</h1>
        <p className="mt-2 text-body text-ink-muted">{copy.message}</p>
        <a href="/" className="btn-command mt-6 justify-center">{copy.home}</a>
      </section>
    </main>
  );
}
