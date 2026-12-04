import { escapeHtml } from '../html.js';
import { buttonClass, linkButton } from '../parts/button.js';
import { demoButton } from '../parts/demoButton.js';
import { photoBand } from '../parts/photoBand.js';

/**
 * Full-bleed calf photo with the headline, the call to action and the live demo in the lower
 * left. `copy.note` (shown only while subscriptions are live) sits under the buttons, then
 * `copy.proof`.
 * @param {{ copy: { title: string, intro: string, note: string | null, proof: string, start: import('../content.js').Link }, photo: import('../content.js').Photo, demo: import('../content.js').ActionButton }} props
 */
export const hero = ({ copy, photo, demo }) => photoBand({
  photo,
  id: 'top',
  scrim: 'fade',
  eager: true,
  imageClass: 'landing-zoom',
  innerClass: 'flex min-h-[600px] items-end pb-20 pt-24 md:min-h-[820px] md:pb-[104px] md:pt-40',
  children: `
    <div class="landing-rise flex min-w-0 max-w-[660px] flex-col gap-6">
      <h1 class="m-0 text-[clamp(2.5rem,7.5vw,4.25rem)] font-extrabold leading-[1.04] tracking-[-0.035em] text-white">${escapeHtml(copy.title)}</h1>
      <p class="max-w-[560px] text-[clamp(1.0625rem,2vw,1.1875rem)] leading-relaxed text-mist-200">${escapeHtml(copy.intro)}</p>
      <div class="mt-1 flex flex-wrap gap-3">
        ${linkButton(copy.start)}
        ${demoButton(demo, { className: buttonClass({ variant: 'light' }), withIcon: true })}
      </div>${copy.note ? `
      <p class="text-[15px] font-semibold text-mist-100">${escapeHtml(copy.note)}</p>` : ''}
      <p class="text-[15px] text-mist-200">${escapeHtml(copy.proof)}</p>
    </div>`,
});
